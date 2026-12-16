import { Annotation, END, START, StateGraph } from "@langchain/langgraph";
import {
  AIMessage,
  BaseMessage,
  HumanMessage,
  SystemMessage,
  ToolMessage,
} from "@langchain/core/messages";
import { tool } from "@langchain/core/tools";
import { ChatOpenAI } from "@langchain/openai";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { z } from "zod";
import {
  RUST_BACKEND_URL,
  fetchRustAvailableUnits,
  fetchRustProjectWithUnits,
  fetchRustProjects,
} from "@/lib/rustApi";
import {
  COMPANY_INFO,
  USD_TO_GEL,
  type ApartmentUnit,
  type DistrictId,
  type ProjectData,
} from "@/data/projects";
import type { Lang } from "@/data/translations";

export type AIIntent =
  | "greeting"
  | "project_brief"
  | "unit_search"
  | "financing"
  | "comparison"
  | "booking"
  | "general";

export interface RecommendedUnitCard {
  id: string;
  projectSlug: string;
  projectTitle: string;
  district: string;
  floor: number;
  flatNumber: number;
  rooms: number;
  areaSqm: number;
  totalPriceUsd: number;
  pricePerSqmUsd: number;
  orientation: string;
  hasSketchfab: boolean;
  imageUrl: string;
  deliveryCondition: string;
  endDate: string;
}

export interface ChatTurnInput {
  role: "user" | "assistant";
  content: string;
}

export interface AdvisorGraphResult {
  reply: string;
  intent: AIIntent;
  recommendedUnits: RecommendedUnitCard[];
  suggestedPrompts: string[];
  graphTrace: string[];
  provider: string;
  durationMs: number;
  bookedLeadId?: number | null;
}

export interface ProjectBriefResult {
  projectSlug: string;
  investmentScore: number;
  rentalYieldPct: string;
  demandVerdict: string;
  architecturalSummary: string;
  bestValueUnit: RecommendedUnitCard | null;
  suggestedPrompts: string[];
  graphTrace: string[];
  provider: string;
  durationMs: number;
}

function getConfiguredChatModel() {
  const openaiKey = process.env.OPENAI_API_KEY;
  if (openaiKey) {
    return {
      provider: "openai-gpt-4o-mini",
      model: new ChatOpenAI({
        apiKey: openaiKey,
        model: "gpt-4o-mini",
        temperature: 0.45,
      }),
    };
  }
  const geminiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (geminiKey) {
    return {
      provider: "gemini-2.0-flash",
      model: new ChatGoogleGenerativeAI({
        apiKey: geminiKey,
        model: "gemini-2.0-flash",
        temperature: 0.45,
      }),
    };
  }
  return null;
}

function toRecommendedCard(
  u: ApartmentUnit,
  proj: ProjectData,
  lang: Lang
): RecommendedUnitCard {
  return {
    id: u.id,
    projectSlug: u.projectSlug,
    projectTitle: proj.title[lang],
    district: proj.districtLabel[lang],
    floor: u.floor,
    flatNumber: u.flatNumber,
    rooms: u.rooms,
    areaSqm: u.areaSqm,
    totalPriceUsd: u.totalPriceUsd,
    pricePerSqmUsd: u.pricePerSqmUsd,
    orientation: u.orientation,
    hasSketchfab: Boolean(u.sketchfabEmbedUrl),
    imageUrl: u.officialRenderUrl ?? proj.heroImage,
    deliveryCondition: proj.deliveryCondition,
    endDate: proj.endDate,
  };
}

// ============================================================================
// REAL LANGGRAPH TOOL-CALLING AGENT (OpenAI GPT-4o-mini + 5 Rust-Backed Tools)
// Graph: START -> agent -> (tools -> agent)* -> finalize -> END
// ============================================================================
export async function runPropertyAdvisorGraph(input: {
  message: string;
  history?: ChatTurnInput[];
  projectSlug?: string | null;
  floor?: number | null;
  flatNumber?: number | null;
  lang?: Lang;
  currency?: "USD" | "GEL";
}): Promise<AdvisorGraphResult> {
  const start = Date.now();
  const lang: Lang = input.lang === "ka" ? "ka" : "en";
  const currency: "USD" | "GEL" = input.currency === "GEL" ? "GEL" : "USD";

  // Collected side-channel artifacts from real tool invocations during this turn
  let collectedUnits: RecommendedUnitCard[] = [];
  let bookedLeadId: number | null = null;
  let detectedIntent: AIIntent = "general";
  const graphTrace: string[] = [];

  // ----- 5 Real LangChain Tools wired directly to our Rust Axum (:8080) API -----
  const searchApartmentsTool = tool(
    async (args) => {
      detectedIntent = "unit_search";
      const allProjects = await fetchRustProjects();
      const projMap = new Map(allProjects.map((p) => [p.slug, p]));

      let pool: ApartmentUnit[] = [];
      if (args.projectSlug) {
        const res = await fetchRustProjectWithUnits(args.projectSlug);
        pool = res.units.filter((u) => u.status === "AVAILABLE");
      } else {
        pool = await fetchRustAvailableUnits();
      }

      const filtered = pool.filter((u) => {
        const p = projMap.get(u.projectSlug);
        if (!p) return false;
        if (args.district && p.district !== args.district) return false;
        if (args.rooms && u.rooms !== args.rooms) return false;
        if (args.minAreaSqm && u.areaSqm < args.minAreaSqm) return false;
        if (args.maxBudgetUsd && u.totalPriceUsd > args.maxBudgetUsd) return false;
        return true;
      });

      filtered.sort((a, b) => {
        if (args.sortBy === "area_desc") return b.areaSqm - a.areaSqm;
        if (args.sortBy === "floor_desc") return b.floor - a.floor;
        const aSk = a.sketchfabEmbedUrl ? 1 : 0;
        const bSk = b.sketchfabEmbedUrl ? 1 : 0;
        if (aSk !== bSk) return bSk - aSk;
        return a.totalPriceUsd - b.totalPriceUsd;
      });

      const top = filtered.slice(0, 4);
      collectedUnits = top.map((u) =>
        toRecommendedCard(u, projMap.get(u.projectSlug)!, lang)
      );

      return JSON.stringify({
        totalMatches: filtered.length,
        currency,
        usdToGel: USD_TO_GEL,
        topResults: collectedUnits,
      });
    },
    {
      name: "search_apartments",
      description:
        "Search live available apartments in Tbilisi from New Group's Rust/SQLite database. Call ONLY when the user asks to find, search, recommend, or browse apartments or asks for cheapest/best flats.",
      schema: z.object({
        projectSlug: z
          .string()
          .optional()
          .describe(
            "Optional exact project slug: universiteti, paliashvili, nucubidze4, vazisubani, digomi2025, kavtaradze19, aleksidze, kavtaradze-58"
          ),
        district: z
          .enum(["saburtalo", "vake", "dighomi", "vazisubani", "didube"])
          .optional()
          .describe("Optional Tbilisi district filter"),
        rooms: z.number().int().min(1).max(4).optional(),
        minAreaSqm: z.number().optional(),
        maxBudgetUsd: z.number().optional(),
        sortBy: z
          .enum(["price_asc", "area_desc", "floor_desc"])
          .optional(),
      }),
    }
  );

  const getProjectDetailsTool = tool(
    async (args) => {
      if (detectedIntent === "general") detectedIntent = "project_brief";
      const { project, units } = await fetchRustProjectWithUnits(args.slug);
      if (!project) return JSON.stringify({ error: "Project not found" });
      const available = units.filter((u) => u.status === "AVAILABLE");
      const minUnit = available[0];
      if (minUnit && collectedUnits.length === 0) {
        collectedUnits = available
          .slice(0, 2)
          .map((u) => toRecommendedCard(u, project, lang));
      }
      return JSON.stringify({
        slug: project.slug,
        title: project.title[lang],
        district: project.districtLabel[lang],
        address: project.address[lang],
        status: project.status,
        floors: project.floors,
        totalFlats: project.flats,
        parkingSpaces: project.parkingSpaces,
        soldPercentage: project.soldPercentage,
        availableUnitsCount: available.length,
        deliveryCondition: project.deliveryCondition,
        handoverDate: project.endDate,
        priceFromPerSqmUsd: project.priceFromPerSqmUsd,
        highlights: project.highlights[lang],
        nearbyLandmarks: project.nearbyLandmarks,
        sampleAvailableUnit: minUnit
          ? {
              floor: minUnit.floor,
              flatNumber: minUnit.flatNumber,
              areaSqm: minUnit.areaSqm,
              rooms: minUnit.rooms,
              totalPriceUsd: minUnit.totalPriceUsd,
            }
          : null,
      });
    },
    {
      name: "get_project_details",
      description:
        "Fetch live architectural details, delivery date, sold%, highlights, landmarks, and open availability for a specific New Group project.",
      schema: z.object({
        slug: z
          .string()
          .describe(
            "Project slug: universiteti, paliashvili, nucubidze4, kavtaradze-58, vazisubani, digomi2025, kavtaradze19, aleksidze, dighmis-korpusi, gogoli, kavtaradze, kavtaradze58, digomimasivi, marshalgelovani, okroskidobani, nutsubidze"
          ),
      }),
    }
  );

  const calculatePaymentPlanTool = tool(
    async (args) => {
      detectedIntent = "financing";
      const downPct = args.downPaymentPercent ?? 20;
      const months = args.months ?? 24;
      const upfrontUsd = Math.round((args.totalPriceUsd * downPct) / 100);
      const principalUsd = args.totalPriceUsd - upfrontUsd;
      const internalMonthlyUsd = Math.round(principalUsd / months);
      const r = 0.085 / 12;
      const mortgageMonths = Math.max(months, 60);
      const mortgageMonthlyUsd = Math.round(
        (principalUsd * r) / (1 - Math.pow(1 + r, -mortgageMonths))
      );

      return JSON.stringify({
        totalPriceUsd: args.totalPriceUsd,
        totalPriceGel: Math.round(args.totalPriceUsd * USD_TO_GEL),
        downPaymentPercent: downPct,
        upfrontUsd,
        upfrontGel: Math.round(upfrontUsd * USD_TO_GEL),
        developerInternalZeroPercent: {
          months,
          monthlyUsd: internalMonthlyUsd,
          monthlyGel: Math.round(internalMonthlyUsd * USD_TO_GEL),
        },
        georgianBankMortgage85Apr: {
          months: mortgageMonths,
          monthlyUsd: mortgageMonthlyUsd,
          monthlyGel: Math.round(mortgageMonthlyUsd * USD_TO_GEL),
        },
      });
    },
    {
      name: "calculate_payment_plan",
      description:
        "Compute exact 0% developer internal installment and 8.5% APR Georgian bank mortgage monthly payments in USD and GEL.",
      schema: z.object({
        totalPriceUsd: z.number().positive(),
        downPaymentPercent: z.number().min(10).max(80).optional(),
        months: z.number().int().min(6).max(180).optional(),
      }),
    }
  );

  const compareProjectsTool = tool(
    async (args) => {
      detectedIntent = "comparison";
      const [a, b] = await Promise.all([
        fetchRustProjectWithUnits(args.slugA),
        fetchRustProjectWithUnits(args.slugB),
      ]);
      const summarize = (res: typeof a) =>
        res.project
          ? {
              slug: res.project.slug,
              title: res.project.title[lang],
              district: res.project.districtLabel[lang],
              floors: res.project.floors,
              flats: res.project.flats,
              soldPercentage: res.project.soldPercentage,
              availableUnits: res.project.availableUnits,
              deliveryCondition: res.project.deliveryCondition,
              endDate: res.project.endDate,
              priceFromPerSqmUsd: res.project.priceFromPerSqmUsd,
              tagline: res.project.tagline[lang],
            }
          : null;
      return JSON.stringify({
        projectA: summarize(a),
        projectB: summarize(b),
      });
    },
    {
      name: "compare_projects",
      description:
        "Compare two New Group developments side-by-side using live Rust/SQLite telemetry.",
      schema: z.object({
        slugA: z.string(),
        slugB: z.string(),
      }),
    }
  );

  const bookViewingLeadTool = tool(
    async (args) => {
      detectedIntent = "booking";
      const res = await fetch(`${RUST_BACKEND_URL}/api/leads`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "concierge",
          name: args.name,
          phone: args.phone,
          email: args.email ?? "",
          message: args.notes ?? "Booked via LangGraph AI Property Advisor",
          projectSlug: args.projectSlug ?? input.projectSlug ?? null,
          projectTitle: args.projectTitle ?? null,
          floor: args.floor ?? input.floor ?? null,
          flatNumber: args.flatNumber ?? input.flatNumber ?? null,
        }),
      });
      if (!res.ok) {
        return JSON.stringify({ ok: false, error: "Could not save viewing booking" });
      }
      const data = (await res.json()) as { lead?: { id: number }; id?: number };
      bookedLeadId = data.lead?.id ?? data.id ?? null;
      return JSON.stringify({
        ok: true,
        leadId: bookedLeadId,
        message: "Private viewing request saved in New Group Sales CRM.",
      });
    },
    {
      name: "book_viewing_lead",
      description:
        "Book a private viewing or consultation directly into New Group's Rust/SQLite Sales CRM when the user provides BOTH their name and phone number.",
      schema: z.object({
        name: z.string(),
        phone: z.string(),
        email: z.string().optional(),
        projectSlug: z.string().optional(),
        projectTitle: z.string().optional(),
        floor: z.number().int().optional(),
        flatNumber: z.number().int().optional(),
        notes: z.string().optional(),
      }),
    }
  );

  const allTools = [
    searchApartmentsTool,
    getProjectDetailsTool,
    calculatePaymentPlanTool,
    compareProjectsTool,
    bookViewingLeadTool,
  ];
  const toolMap = new Map<string, (typeof allTools)[number]>(
    allTools.map((t) => [t.name, t])
  );

  const configured = getConfiguredChatModel();

  // ---------------- REAL LANGGRAPH CONDITIONAL TOOL-CALLING GRAPH ----------------
  if (configured) {
    try {
      const boundModel = configured.model.bindTools(allTools);

      const AgentGraphState = Annotation.Root({
        messages: Annotation<BaseMessage[]>({
          reducer: (x, y) => x.concat(y),
          default: () => [],
        }),
        steps: Annotation<number>({
          reducer: (_x, y) => y,
          default: () => 0,
        }),
      });

      const agentNode = async (state: typeof AgentGraphState.State) => {
        graphTrace.push(`llm:${configured.provider}`);
        const response = await boundModel.invoke(state.messages);
        return { messages: [response], steps: state.steps + 1 };
      };

      const toolNode = async (state: typeof AgentGraphState.State) => {
        const last = state.messages[state.messages.length - 1] as AIMessage;
        const calls = last.tool_calls ?? [];
        const outputs: ToolMessage[] = [];

        for (const call of calls) {
          graphTrace.push(`tool:${call.name}(rust:8080)`);
          const fn = toolMap.get(call.name);
          let content = JSON.stringify({ error: `Unknown tool ${call.name}` });
          if (fn) {
            try {
              const res = await (fn as unknown as { invoke: (a: unknown) => Promise<string> }).invoke(
                call.args
              );
              content = typeof res === "string" ? res : JSON.stringify(res);
            } catch (err) {
              content = JSON.stringify({ error: String(err) });
            }
          }
          outputs.push(
            new ToolMessage({
              content,
              tool_call_id: call.id ?? call.name,
              name: call.name,
            })
          );
        }
        return { messages: outputs };
      };

      const shouldContinue = (state: typeof AgentGraphState.State) => {
        if (state.steps >= 3) return END;
        const last = state.messages[state.messages.length - 1] as AIMessage;
        if (last.tool_calls && last.tool_calls.length > 0) {
          return "tools";
        }
        return END;
      };

      const graph = new StateGraph(AgentGraphState)
        .addNode("agent", agentNode)
        .addNode("tools", toolNode)
        .addEdge(START, "agent")
        .addConditionalEdges("agent", shouldContinue, {
          tools: "tools",
          [END]: END,
        })
        .addEdge("tools", "agent")
        .compile();

      const systemPrompt = `You are the Senior Private Property & Architecture Advisor for **LLC New Group** (Tbilisi, Georgia — operating since 2016, HQ at 60 Peter Kavtaradze St, ID 405203694, WhatsApp +995 595 485 959).

CRITICAL BEHAVIOR & STYLE RULES:
1. Write like a world-class private luxury real estate advisor (Sotheby's / Knight Frank caliber): warm, editorial, concise, insightful, and genuinely helpful—NEVER like a robotic database dump!
2. NEVER output repetitive numbered spec checklists ("- Location:", "- Floor:", "- Flat Number:", "- Orientation:", "- 3D Tour Available: Yes"). Whenever you call \`search_apartments\` or \`get_project_details\`, the UI AUTOMATICALLY renders rich visual 3D apartment cards with photos, exact specs, prices, and "Inspect in 3D" buttons right underneath your message!
3. Instead of listing raw specs, synthesize **the story and trade-offs** in 2–4 crisp sentences:
   - Explain *why* each standout option fits the buyer (e.g., Vake boutique prestige vs. Saburtalo high-floor panoramic value vs. high-yield entry price).
   - Reference flats naturally by name (e.g., **Paliashvili #10**, **University F19 #159**), highlight the #1 standout value or lifestyle edge, and end with 1 sharp, natural question to help narrow their choice.
4. On simple greetings ("hello", "hi", "გამარჯობა"), greet warmly in their language without calling any tools or showing apartment cards.
5. Always use your live Rust/SQLite tools for real numbers, budgets, comparisons, and financing math. If the user provides their name + phone to schedule a viewing, call \`book_viewing_lead\` immediately.
6. Active New Group projects (slugs):
   - \`universiteti\` (New Group University — Saburtalo, 20F, Green Frame, 3-wing copper/charcoal/white landmark)
   - \`paliashvili\` (New Group Paliashvili — Vake, 9F, 32 boutique residences, bronze + travertine facade)
   - \`nucubidze4\` (Nutsubidze IV — Saburtalo/Nutsubidze, 8F, concrete + timber waffle grid)
   - \`kavtaradze-58\` (Qavtaradze 58 — Saburtalo, 8F, 100% sold)
   - \`vazisubani\` (Vazisubani — 10F, White Frame, twin timber louver ribbons)
   - \`digomi2025\` (New Group Dighomi 2027 — 6F sandstone monolith, 25 boutique units)
   - \`kavtaradze19\` (Qavtaradze 19 — Saburtalo, 8F, classical arches + steel fins)
   - \`aleksidze\` (Aleksidze #2 — Saburtalo/Sports Palace, 11F, concrete + copper spine)
7. White Frame = seismic monolithic frame, partitions, plastered walls, leveled screed, double-glazed windows, armored door. Green Frame = White Frame + complete MEP electrical wiring, pre-installed radiant heating pipes, acoustic insulation, tiled balconies.
8. Respond in ${lang === "ka" ? "Georgian (ქართული)" : "English"} (or match the exact language the user writes in). Display currency in ${currency} (1 USD = ${USD_TO_GEL} GEL). Use **bold** lightly for emphasis; do NOT use markdown \`###\` headings or markdown URL links (the interactive cards handle navigation!).
9. User's current page context: ${
        input.projectSlug
          ? `Viewing project "${input.projectSlug}"${input.floor ? `, Floor ${input.floor}` : ""}${input.flatNumber ? `, Flat #${input.flatNumber}` : ""}.`
          : "Homepage / General browsing."
      }`;

      const historyMsgs: BaseMessage[] = (input.history ?? [])
        .slice(-8)
        .map((h) =>
          h.role === "user"
            ? new HumanMessage(h.content)
            : new AIMessage(h.content)
        );

      const finalState = await graph.invoke({
        messages: [
          new SystemMessage(systemPrompt),
          ...historyMsgs,
          new HumanMessage(input.message),
        ],
        steps: 0,
      });

      const lastMsg = finalState.messages[finalState.messages.length - 1];
      const reply =
        typeof lastMsg.content === "string"
          ? lastMsg.content.trim()
          : "How can I help you explore New Group's Tbilisi residences today?";

      const qLower = input.message.trim().toLowerCase();
      if (
        graphTrace.length === 1 &&
        /^(hi|hello|hey|გამარჯობა|სალამი|yo|good\s+(morning|afternoon|evening))\b/.test(
          qLower
        )
      ) {
        detectedIntent = "greeting";
      }

      const suggestedPrompts = buildDynamicSuggestions(
        detectedIntent,
        input.projectSlug ?? null,
        lang
      );

      return {
        reply,
        intent: detectedIntent,
        recommendedUnits: collectedUnits,
        suggestedPrompts,
        graphTrace,
        provider: configured.provider,
        durationMs: Date.now() - start,
        bookedLeadId,
      };
    } catch (err) {
      console.error("OpenAI/LangGraph agent error (falling back cleanly):", err);
      graphTrace.push("fallback:local");
    }
  }

  // Graceful offline fallback ONLY if no API key or upstream network failure
  const q = input.message.trim().toLowerCase();
  const isGreeting =
    /^(hi|hello|hey|გამარჯობა|სალამი|good\s+(morning|afternoon|evening))\b/.test(q);
  const reply = isGreeting
    ? lang === "ka"
      ? "გამარჯობა! მოხარული ვარ თქვენი გაცნობით. რით შემიძლია დაგეხმაროთ დღეს — ვეძებოთ ბინა კონკრეტულ უბანში, გამოვთვალოთ 0%-იანი შიდა განვადება, თუ შევადაროთ ჩვენი მიმდინარე 3D პროექტები?"
      : "Hello! Welcome to **New Group Tbilisi**. I can help you discover available apartments by budget or district, compare our 8 active developments, calculate 0% internal installments, or book a private viewing. What kind of home or investment are you looking for?"
    : `I'm connected to New Group's live Rust backend (${COMPANY_INFO.phones[0]}). Ask me to search apartments by district/budget, compare towers, or compute 0% installment plans!`;

  return {
    reply,
    intent: isGreeting ? "greeting" : "general",
    recommendedUnits: [],
    suggestedPrompts: buildDynamicSuggestions(
      isGreeting ? "greeting" : "general",
      input.projectSlug ?? null,
      lang
    ),
    graphTrace: [...graphTrace, "langgraph-fallback"],
    provider: "langgraph-fallback",
    durationMs: Date.now() - start,
    bookedLeadId: null,
  };
}

function buildDynamicSuggestions(
  intent: AIIntent,
  projectSlug: string | null,
  lang: Lang
): string[] {
  if (lang === "ka") {
    if (intent === "greeting") {
      return [
        "მაჩვენე საუკეთესო 3-ოთახიანი ბინა საბურთალოზე",
        "შეადარე ნიუ გრუპ უნივერსიტეტი და ფალიაშვილი",
        "რა განსხვავებაა თეთრ და მწვანე კარკასს შორის?",
      ];
    }
    return [
      "გამოთვალე 0% შიდა განვადება 20% პირველადით",
      "რომელი ბინაა ყველაზე ხელმისაწვდომი?",
      "მინდა ვიზიტის დაჯავშნა ოფისში",
    ];
  }

  if (intent === "greeting") {
    return projectSlug
      ? [
          `Tell me about ${projectSlug} & best available flats`,
          "Find 2 or 3-room apartments under $200k",
          "Compare White Frame vs Green Frame",
        ]
      : [
          "Find 3-room flats under $250k in Saburtalo",
          "Compare University Tower vs Paliashvili Vake",
          "What's the most affordable residence right now?",
        ];
  }
  if (intent === "unit_search") {
    return [
      "Calculate 0% installment for the top pick",
      "Compare Saburtalo vs Vake rental yields",
      "Show me 2-room options instead",
    ];
  }
  if (intent === "financing") {
    return [
      "Recalculate with 30% down payment",
      "Compare White Frame vs Green Frame delivery",
      "Book a private viewing at Qavtaradze 60 HQ",
    ];
  }
  return [
    "Find available 3-room residences in Tbilisi",
    "Calculate 0% developer installment plan",
    "Compare University Tower vs Nutsubidze IV",
  ];
}

// ============================================================================
// LANGGRAPH STATE GRAPH #2: PER-PROJECT ARCHITECTURAL & INVESTMENT BRIEF
// Uses live Rust Axum data + OpenAI GPT-4o-mini (cached 5m per slug+lang)
// ============================================================================
const briefCache = new Map<
  string,
  { expiresAt: number; data: ProjectBriefResult }
>();

const BriefState = Annotation.Root({
  slug: Annotation<string>,
  lang: Annotation<Lang>,
  project: Annotation<(ProjectData & { availableUnits: number }) | null>,
  units: Annotation<ApartmentUnit[]>,
  investmentScore: Annotation<number>,
  rentalYieldPct: Annotation<string>,
  demandVerdict: Annotation<string>,
  architecturalSummary: Annotation<string>,
  bestValueUnit: Annotation<RecommendedUnitCard | null>,
  suggestedPrompts: Annotation<string[]>,
  provider: Annotation<string>,
  trace: Annotation<string[]>,
});

async function loadProjectContextNode(state: typeof BriefState.State) {
  const { project, units } = await fetchRustProjectWithUnits(state.slug);
  return {
    project,
    units,
    trace: [...state.trace, `rustLoadProject(${state.slug})`],
  };
}

async function computeInvestmentMetricsNode(state: typeof BriefState.State) {
  const p = state.project;
  if (!p) {
    return { trace: [...state.trace, "computeMetrics(not_found)"] };
  }

  const districtScoreMap: Record<DistrictId, number> = {
    vake: 96,
    saburtalo: 93,
    dighomi: 88,
    didube: 86,
    vazisubani: 85,
  };
  const baseScore = districtScoreMap[p.district] ?? 86;
  const velocityBonus = p.soldPercentage >= 80 ? 3 : p.soldPercentage >= 50 ? 2 : 1;
  const investmentScore = Math.min(99, baseScore + velocityBonus);

  const yieldMap: Record<DistrictId, string> = {
    vake: "8.4% – 9.6%",
    saburtalo: "8.8% – 10.2%",
    dighomi: "7.8% – 8.9%",
    didube: "8.2% – 9.4%",
    vazisubani: "7.9% – 9.1%",
  };
  const rentalYieldPct = yieldMap[p.district] ?? "8.2% – 9.5%";

  const available = state.units.filter((u) => u.status === "AVAILABLE");
  available.sort((a, b) => {
    const aSk = a.sketchfabEmbedUrl ? 1 : 0;
    const bSk = b.sketchfabEmbedUrl ? 1 : 0;
    if (aSk !== bSk) return bSk - aSk;
    return a.pricePerSqmUsd - b.pricePerSqmUsd;
  });

  const bestValueUnit = available[0]
    ? toRecommendedCard(available[0], p, state.lang)
    : null;

  const isKa = state.lang === "ka";
  const demandVerdict =
    p.soldPercentage >= 95
      ? isKa
        ? "უმაღლესი მოთხოვნა — ბოლო ბინები"
        : "Peak Scarcity • Final Allocation"
      : p.soldPercentage >= 75
        ? isKa
          ? "მაღალი მოთხოვნა • სწრაფი რეალიზაცია"
          : "High Absorption • Prime Inventory"
        : isKa
          ? "ადრეული ფაზა • საუკეთესო საინვესტიციო ფასი"
          : "Early Appreciation Window • Best Selection";

  return {
    investmentScore,
    rentalYieldPct,
    demandVerdict,
    bestValueUnit,
    trace: [...state.trace, `metrics(${investmentScore}/100)`],
  };
}

async function composeProjectBriefNode(state: typeof BriefState.State) {
  const p = state.project;
  const isKa = state.lang === "ka";
  if (!p) {
    return {
      architecturalSummary: "Project not found.",
      provider: "fallback",
      trace: [...state.trace, "composeBrief(empty)"],
    };
  }

  const configured = getConfiguredChatModel();
  let architecturalSummary = "";
  let provider = "langgraph-fallback";

  if (configured) {
    try {
      const res = await configured.model.invoke([
        new SystemMessage(
          `You are New Group's luxury Tbilisi real estate analyst. Write a sharp, compelling 2-sentence executive architectural & investment brief in ${
            isKa ? "Georgian (ქართული)" : "English"
          } with no markdown headings or bullet points. Ground strictly in these facts: ${p.title.en}, district: ${p.districtLabel.en}, ${p.floors} floors, ${p.soldPercentage}% sold, ${p.availableUnits} open units, ${p.deliveryCondition.replace("_", " ")}, handover ${p.endDate}, starting at $${p.priceFromPerSqmUsd}/m², nearby: ${p.nearbyLandmarks.map((l) => l.label.en).join(", ")}.`
        ),
        new HumanMessage("Generate the 2-sentence executive brief."),
      ]);
      architecturalSummary =
        typeof res.content === "string" ? res.content.trim() : "";
      provider = configured.provider;
    } catch (err) {
      console.warn("Project brief LLM fallback:", err);
    }
  }

  if (!architecturalSummary) {
    const landmark =
      p.nearbyLandmarks[0]?.label[state.lang] ?? p.districtLabel[state.lang];
    architecturalSummary = isKa
      ? `${p.title.ka} (${p.floors} სართული) გამოირჩევა ${landmark}-თან სიახლოვით და ${p.soldPercentage}%-იანი რეალიზაციით.`
      : `${p.title.en} pairs ${p.floors}-story ${p.deliveryCondition.replace("_", " ").toLowerCase()} architecture with direct access to ${landmark} and ${p.soldPercentage}% buyer absorption.`;
  }

  const suggestedPrompts = isKa
    ? [
        `გამოთვალე 0% განვადება ${p.shortName.ka}-სთვის`,
        `რომელია საუკეთესო ბინა ${p.shortName.ka}-ში?`,
        `შეადარე ${p.shortName.ka} სხვა უბნებს`,
      ]
    : [
        `Calculate 0% installment for ${p.shortName.en}`,
        `Best available apartment in ${p.shortName.en}?`,
        `Compare ${p.shortName.en} vs Paliashvili Vake`,
      ];

  return {
    architecturalSummary,
    suggestedPrompts,
    provider,
    trace: [...state.trace, `llm:${provider}`],
  };
}

const compiledProjectBriefGraph = new StateGraph(BriefState)
  .addNode("loadProjectContext", loadProjectContextNode)
  .addNode("computeInvestmentMetrics", computeInvestmentMetricsNode)
  .addNode("composeProjectBrief", composeProjectBriefNode)
  .addEdge(START, "loadProjectContext")
  .addEdge("loadProjectContext", "computeInvestmentMetrics")
  .addEdge("computeInvestmentMetrics", "composeProjectBrief")
  .addEdge("composeProjectBrief", END)
  .compile();

export async function runProjectBriefGraph(
  slug: string,
  lang: Lang = "en"
): Promise<ProjectBriefResult | null> {
  const cacheKey = `${slug}:${lang}`;
  const cached = briefCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const start = Date.now();
  const out = await compiledProjectBriefGraph.invoke({
    slug,
    lang,
    project: null,
    units: [],
    investmentScore: 0,
    rentalYieldPct: "",
    demandVerdict: "",
    architecturalSummary: "",
    bestValueUnit: null,
    suggestedPrompts: [],
    provider: "langgraph-fallback",
    trace: [],
  });

  if (!out.project) return null;

  const result: ProjectBriefResult = {
    projectSlug: slug,
    investmentScore: out.investmentScore,
    rentalYieldPct: out.rentalYieldPct,
    demandVerdict: out.demandVerdict,
    architecturalSummary: out.architecturalSummary,
    bestValueUnit: out.bestValueUnit,
    suggestedPrompts: out.suggestedPrompts,
    graphTrace: out.trace,
    provider: out.provider,
    durationMs: Date.now() - start,
  };

  briefCache.set(cacheKey, {
    expiresAt: Date.now() + 1000 * 60 * 5,
    data: result,
  });

  return result;
}
