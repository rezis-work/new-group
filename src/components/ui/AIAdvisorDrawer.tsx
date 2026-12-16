"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  X,
  Bot,
  Send,
  Sparkles,
  ArrowUpRight,
  Cpu,
  Building2,
  Loader2,
  Box,
  Compass,
  CalendarCheck2,
} from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { USD_TO_GEL } from "@/data/projects";
import type { RecommendedUnitCard } from "@/lib/ai/agentGraph";

interface UIMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  recommendedUnits?: RecommendedUnitCard[];
  suggestedPrompts?: string[];
  graphTrace?: string[];
  provider?: string;
  durationMs?: number;
  bookedLeadId?: number | null;
}

function renderRichText(text: string) {
  const lines = text.split("\n");
  return lines.map((rawLine, lineIdx) => {
    const headingMatch = rawLine.match(/^#{1,4}\s+(.*)$/);
    const cleanLine = headingMatch ? headingMatch[1] : rawLine;
    const tokens = cleanLine.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g);
    const rendered = tokens.map((part, idx) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={idx} className="font-semibold text-white">
            {part.slice(2, -2)}
          </strong>
        );
      }
      const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        return (
          <a
            key={idx}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#7ec4ff] underline underline-offset-2 hover:text-white"
          >
            {linkMatch[1]}
          </a>
        );
      }
      return <span key={idx}>{part}</span>;
    });
    if (rawLine.trim() === "") {
      return <span key={lineIdx} className="block h-2" />;
    }
    if (headingMatch) {
      return (
        <span
          key={lineIdx}
          className="block font-semibold text-[#D9B682] mt-2 mb-0.5"
        >
          {rendered}
        </span>
      );
    }
    return (
      <span key={lineIdx} className="block">
        {rendered}
      </span>
    );
  });
}

export function AIAdvisorDrawer() {
  const { lang, currency, aiOpen, aiContext, closeAi, openConcierge } =
    useAppStore();
  const [messages, setMessages] = useState<UIMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const lastInitialPromptRef = useRef<string | null>(null);

  // Body scroll lock + Escape key handling (fixes sidebar scroll bleed)
  useEffect(() => {
    if (!aiOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeAi();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [aiOpen, closeAi]);

  // Seed welcome message on first open
  useEffect(() => {
    if (!aiOpen) return;
    if (messages.length === 0) {
      setMessages([
        {
          id: "welcome",
          role: "assistant",
          content:
            lang === "ka"
              ? `გამარჯობა! მე ვარ **ნიუ გრუპის LangGraph + LangChain AI მრჩეველი**, პირდაპირ დაკავშირებული ჩვენს SQLite ბაზასთან. მკითხეთ ნებისმიერი პროექტის, თავისუფალი ბინის ან 0%-იანი განვადების შესახებ.`
              : `Hello! I'm the **New Group LangGraph + LangChain AI Advisor**, wired live into our SQLite inventory across all 16 Tbilisi developments. Ask me to find apartments, compare towers, or run 0% installment math.`,
          suggestedPrompts: aiContext?.projectTitle
            ? [
                `Best available apartment in ${aiContext.projectTitle}?`,
                `Calculate 0% installment for ${aiContext.projectTitle}`,
                "Compare White Frame vs Green Frame",
              ]
            : [
                "Find 3-room flats under $250k in Saburtalo",
                "Compare University Tower vs Paliashvili Vake",
                "Calculate 0% installment for Flat #159",
              ],
          graphTrace: ["langgraph:ready", "sqlite:connected"],
          provider: "langgraph-agent",
        },
      ]);
    }
  }, [aiOpen, lang, messages.length, aiContext?.projectTitle]);

  // Auto-send initialPrompt if triggered from a project brief chip
  useEffect(() => {
    if (
      aiOpen &&
      aiContext?.initialPrompt &&
      aiContext.initialPrompt !== lastInitialPromptRef.current
    ) {
      lastInitialPromptRef.current = aiContext.initialPrompt;
      void sendQuery(aiContext.initialPrompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aiOpen, aiContext?.initialPrompt]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const formatMoney = (usd: number) =>
    currency === "GEL"
      ? `₾${Math.round(usd * USD_TO_GEL).toLocaleString()}`
      : `$${Math.round(usd).toLocaleString()}`;

  const sendQuery = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg: UIMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const history = messages
        .filter((m) => m.id !== "welcome")
        .slice(-6)
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          history,
          projectSlug: aiContext?.projectSlug ?? null,
          floor: aiContext?.floor ?? null,
          flatNumber: aiContext?.flatNumber ?? null,
          lang,
          currency,
        }),
      });

      if (!res.ok) throw new Error("AI request failed");

      const data = (await res.json()) as {
        reply: string;
        recommendedUnits?: RecommendedUnitCard[];
        suggestedPrompts?: string[];
        graphTrace?: string[];
        provider?: string;
        durationMs?: number;
        bookedLeadId?: number | null;
      };

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: data.reply,
          recommendedUnits: data.recommendedUnits,
          suggestedPrompts: data.suggestedPrompts,
          graphTrace: data.graphTrace,
          provider: data.provider,
          durationMs: data.durationMs,
          bookedLeadId: data.bookedLeadId ?? null,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content:
            "Unable to reach the LangGraph AI backend right now. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  if (!aiOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-black/75 backdrop-blur-sm"
        onClick={closeAi}
      />

      <aside
        data-lenis-prevent
        className="relative w-full max-w-[540px] bg-[#0A101A] border-l border-[#2A8CE6]/30 h-full flex flex-col shadow-2xl"
      >
        {/* Header */}
        <div className="p-5 border-b border-white/10 bg-[#0D1523] flex items-start justify-between gap-3 shrink-0">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[10px] font-mono-tech uppercase tracking-[0.2em] text-[#7ec4ff]">
              <Cpu className="w-3.5 h-3.5 text-[#22C58B]" />
              LANGGRAPH + OPENAI • RUST (:8080)
            </div>
            <h2 className="font-display text-lg font-semibold text-white mt-0.5 flex items-center gap-2">
              <Bot className="w-5 h-5 text-[#D9B682]" />
              <span>AI Property & Architecture Advisor</span>
            </h2>
            {aiContext?.projectTitle && (
              <div className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#D9B682]/15 border border-[#D9B682]/35 text-[10px] font-mono-tech text-[#D9B682]">
                <Building2 className="w-3 h-3" />
                <span>
                  Context: {aiContext.projectTitle}
                  {aiContext.floor ? ` • F${aiContext.floor}` : ""}
                  {aiContext.flatNumber ? ` • #${aiContext.flatNumber}` : ""}
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={closeAi}
            className="p-2 rounded-full bg-white/[0.06] hover:bg-white/15 text-slate-300 cursor-pointer"
            aria-label="Close AI Advisor"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Chat Stream */}
        <div
          data-lenis-prevent
          className="flex-1 overflow-y-auto overscroll-contain p-5 space-y-4"
        >
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${
                msg.role === "user" ? "items-end" : "items-start"
              } gap-2`}
            >
              <div
                className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                  msg.role === "user"
                    ? "bg-gradient-to-r from-[#2A8CE6] to-[#1e6ec0] text-white"
                    : "bg-[#121C2C] border border-white/10 text-slate-200"
                }`}
              >
                {renderRichText(msg.content)}
              </div>

              {/* AI CRM Booking Confirmation Pill */}
              {msg.bookedLeadId && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#22C58B]/15 border border-[#22C58B]/40 text-[11px] font-mono-tech text-[#6ee7b7]">
                  <Sparkles className="w-3 h-3" />
                  <span>Saved to Sales CRM via Rust • Lead #{msg.bookedLeadId}</span>
                </div>
              )}

              {/* LangGraph Node Execution Trace Pill */}
              {msg.graphTrace && msg.graphTrace.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 text-[9px] font-mono-tech text-slate-400">
                  <Sparkles className="w-3 h-3 text-[#22C58B]" />
                  <span>{msg.graphTrace.join(" → ")}</span>
                  {typeof msg.durationMs === "number" && (
                    <span className="text-[#D9B682]">({msg.durationMs}ms)</span>
                  )}
                </div>
              )}

              {/* Rich Editorial Visual 3D Residence Recommendation Cards */}
              {msg.recommendedUnits && msg.recommendedUnits.length > 0 && (
                <div className="w-full space-y-2.5 pt-1.5">
                  <div className="flex items-center justify-between text-[10px] font-mono-tech uppercase tracking-[0.18em] text-[#D9B682]">
                    <span>Curated Live Matches ({msg.recommendedUnits.length})</span>
                    <span className="text-slate-500">Rust SQLite • Real-Time</span>
                  </div>

                  {msg.recommendedUnits.map((u, idx) => {
                    const monthly0 = Math.round((u.totalPriceUsd * 0.8) / 24);
                    return (
                      <div
                        key={u.id}
                        className="group rounded-2xl overflow-hidden bg-gradient-to-br from-[#121c2c] to-[#0b111c] border border-white/10 hover:border-[#D9B682]/55 transition-all shadow-lg"
                      >
                        <div className="flex gap-3.5 p-3">
                          {/* Authentic Architectural Thumbnail */}
                          <div className="relative w-20 h-20 rounded-xl overflow-hidden shrink-0 border border-white/12 bg-[#080C12]">
                            {u.imageUrl ? (
                              <img
                                src={u.imageUrl}
                                alt={u.projectTitle}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <Building2 className="w-6 h-6 text-slate-600" />
                              </div>
                            )}
                            {idx === 0 && (
                              <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-[#D9B682] text-[#080C12] text-[8px] font-mono-tech font-bold uppercase">
                                Top Pick
                              </span>
                            )}
                          </div>

                          {/* Crisp Structured Property Telemetry */}
                          <div className="flex-1 min-w-0 flex flex-col justify-between">
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] font-mono-tech text-[#D9B682] truncate">
                                  {u.projectTitle} • {u.district}
                                </span>
                                {u.hasSketchfab && (
                                  <span className="px-1.5 py-0.5 rounded bg-[#2A8CE6]/20 border border-[#2A8CE6]/40 text-[8px] font-mono-tech text-[#7ec4ff] shrink-0">
                                    3D + VR
                                  </span>
                                )}
                              </div>

                              <div className="flex items-baseline justify-between gap-2 mt-0.5">
                                <div className="font-display text-sm font-semibold text-white truncate">
                                  Flat #{u.flatNumber}{" "}
                                  <span className="text-slate-400 font-normal text-xs">
                                    • Floor {u.floor}
                                  </span>
                                </div>
                                <div className="font-mono-tech text-sm font-bold text-[#22C58B] shrink-0">
                                  {formatMoney(u.totalPriceUsd)}
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 mt-1.5 text-[10px] font-mono-tech text-slate-400">
                              <div className="flex items-center gap-2.5">
                                <span className="text-slate-200">{u.areaSqm} m²</span>
                                <span>{u.rooms}R</span>
                                <span className="inline-flex items-center gap-0.5">
                                  <Compass className="w-3 h-3 text-[#D9B682]" />
                                  {u.orientation}
                                </span>
                              </div>
                              <span className="text-[#D9B682]/90">
                                0% ~{formatMoney(monthly0)}/mo
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Dual Instant Action Footer */}
                        <div className="grid grid-cols-2 border-t border-white/8 divide-x divide-white/8 bg-white/[0.02]">
                          <Link
                            href={`/projects/${u.projectSlug}?floor=${u.floor}&flat=${u.flatNumber}`}
                            onClick={closeAi}
                            className="py-2 px-3 text-[11px] font-mono-tech text-slate-200 hover:text-[#D9B682] hover:bg-white/[0.04] flex items-center justify-center gap-1.5 transition-colors"
                          >
                            <Box className="w-3.5 h-3.5 text-[#D9B682]" />
                            <span>Inspect in 3D</span>
                            <ArrowUpRight className="w-3 h-3" />
                          </Link>
                          <button
                            type="button"
                            onClick={() =>
                              openConcierge({
                                projectSlug: u.projectSlug,
                                projectTitle: u.projectTitle,
                                floor: u.floor,
                                flatNumber: u.flatNumber,
                                areaSqm: u.areaSqm,
                                priceUsd: u.totalPriceUsd,
                                planSummary: `0% Internal (20% down, 24m) • ~${formatMoney(monthly0)}/mo`,
                              })
                            }
                            className="py-2 px-3 text-[11px] font-mono-tech text-[#6ee7b7] hover:bg-[#22C58B]/10 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <CalendarCheck2 className="w-3.5 h-3.5" />
                            <span>Book Viewing</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Contextual Quick Prompts */}
              {msg.suggestedPrompts && msg.suggestedPrompts.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {msg.suggestedPrompts.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => void sendQuery(p)}
                      className="px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 text-[11px] text-slate-300 hover:text-white transition-colors cursor-pointer text-left"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-xs font-mono-tech text-[#7ec4ff] px-3 py-2 rounded-xl bg-[#2A8CE6]/10 border border-[#2A8CE6]/25 w-fit">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Running LangGraph StateGraph + SQLite Retrieval...</span>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Input Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendQuery(input);
          }}
          className="p-4 border-t border-white/10 bg-[#0D1523] flex items-center gap-2 shrink-0"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              lang === "ka"
                ? "მკითხეთ ბინების, ფასების ან განვადების შესახებ..."
                : "Ask about apartments, 0% installments, districts..."
            }
            className="flex-1 px-4 py-3 rounded-xl bg-[#080C12] border border-white/12 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#D9B682]"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="p-3 rounded-xl bg-[#D9B682] hover:bg-[#e5c798] text-[#080C12] disabled:opacity-40 transition-colors cursor-pointer"
            aria-label="Send message"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </aside>
    </div>
  );
}
