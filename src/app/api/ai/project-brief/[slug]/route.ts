import { NextResponse } from "next/server";
import { runProjectBriefGraph } from "@/lib/ai/agentGraph";
import type { Lang } from "@/data/translations";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const url = new URL(req.url);
    const lang: Lang = url.searchParams.get("lang") === "ka" ? "ka" : "en";

    const brief = await runProjectBriefGraph(slug, lang);
    if (!brief) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }
    return NextResponse.json(brief);
  } catch (err) {
    console.error("GET /api/ai/project-brief/[slug] failed:", err);
    return NextResponse.json(
      { error: "Failed to run LangGraph project brief" },
      { status: 500 }
    );
  }
}
