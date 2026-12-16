import { NextResponse } from "next/server";
import { runPropertyAdvisorGraph, type ChatTurnInput } from "@/lib/ai/agentGraph";
import { logAiConversationToRust } from "@/lib/rustApi";
import type { Lang } from "@/data/translations";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      message?: string;
      history?: ChatTurnInput[];
      projectSlug?: string | null;
      floor?: number | null;
      flatNumber?: number | null;
      lang?: Lang;
      currency?: "USD" | "GEL";
    };

    const message = body.message?.trim() ?? "";
    if (!message) {
      return NextResponse.json(
        { error: "Message is required" },
        { status: 400 }
      );
    }

    const result = await runPropertyAdvisorGraph({
      message,
      history: body.history ?? [],
      projectSlug: body.projectSlug ?? null,
      floor: body.floor ?? null,
      flatNumber: body.flatNumber ?? null,
      lang: body.lang === "ka" ? "ka" : "en",
      currency: body.currency === "GEL" ? "GEL" : "USD",
    });

    await logAiConversationToRust({
      projectSlug: body.projectSlug ?? null,
      intent: result.intent,
      provider: result.provider,
      userMessage: message,
      aiReply: result.reply,
      durationMs: result.durationMs,
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error("POST /api/ai/chat failed:", err);
    return NextResponse.json(
      { error: "LangGraph AI advisor failed to respond" },
      { status: 500 }
    );
  }
}
