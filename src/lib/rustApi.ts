import {
  PROJECTS,
  getAllAvailableUnits,
  getProjectInventory,
  type ApartmentUnit,
  type ProjectData,
} from "@/data/projects";

export const RUST_BACKEND_URL =
  process.env.RUST_BACKEND_URL ?? "http://127.0.0.1:8080";

export interface LeadRecord {
  id: number;
  source: "concierge" | "contact";
  name: string;
  phone: string;
  email: string;
  message: string;
  projectSlug: string | null;
  projectTitle: string | null;
  floor: number | null;
  flatNumber: number | null;
  areaSqm: number | null;
  priceUsd: number | null;
  planSummary: string | null;
  status: "NEW" | "CONTACTED" | "VIEWING" | "CLOSED";
  createdAt: string;
}

export interface SubscriberRecord {
  id: number;
  email: string;
  createdAt: string;
}

export interface AIConversationRecord {
  id: number;
  projectSlug: string | null;
  intent: string;
  provider: string;
  userMessage: string;
  aiReply: string;
  durationMs: number;
  createdAt: string;
}

export async function fetchRustProjects(): Promise<
  (ProjectData & { availableUnits: number })[]
> {
  try {
    const res = await fetch(`${RUST_BACKEND_URL}/api/projects`, {
      cache: "no-store",
    });
    if (res.ok) {
      const json = (await res.json()) as {
        projects: (ProjectData & { availableUnits: number })[];
      };
      return json.projects;
    }
  } catch {
    // Graceful fallback if Rust is offline
  }
  return PROJECTS.map((p) => ({
    ...p,
    availableUnits: getProjectInventory(p.slug).filter(
      (u) => u.status === "AVAILABLE"
    ).length,
  }));
}

export async function fetchRustProjectWithUnits(slug: string): Promise<{
  project: (ProjectData & { availableUnits: number }) | null;
  units: ApartmentUnit[];
}> {
  try {
    const res = await fetch(
      `${RUST_BACKEND_URL}/api/projects/${encodeURIComponent(slug)}`,
      { cache: "no-store" }
    );
    if (res.ok) {
      const json = (await res.json()) as {
        project: ProjectData & { availableUnits: number };
        units: ApartmentUnit[];
      };
      return { project: json.project, units: json.units };
    }
  } catch {
    // Graceful fallback
  }
  const base = PROJECTS.find((p) => p.slug === slug);
  if (!base) return { project: null, units: [] };
  const units = getProjectInventory(slug);
  return {
    project: {
      ...base,
      availableUnits: units.filter((u) => u.status === "AVAILABLE").length,
    },
    units,
  };
}

export async function fetchRustAvailableUnits(): Promise<ApartmentUnit[]> {
  try {
    const res = await fetch(`${RUST_BACKEND_URL}/api/units`, {
      cache: "no-store",
    });
    if (res.ok) {
      const json = (await res.json()) as { units: ApartmentUnit[] };
      return json.units;
    }
  } catch {
    // Graceful fallback
  }
  return getAllAvailableUnits();
}

export async function logAiConversationToRust(input: {
  projectSlug?: string | null;
  intent: string;
  provider: string;
  userMessage: string;
  aiReply: string;
  durationMs: number;
}): Promise<void> {
  try {
    await fetch(`${RUST_BACKEND_URL}/api/internal/ai-logs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        projectSlug: input.projectSlug ?? null,
        intent: input.intent,
        provider: input.provider,
        userMessage: input.userMessage,
        aiReply: input.aiReply,
        durationMs: Math.round(input.durationMs),
      }),
    });
  } catch (err) {
    console.warn("Could not persist AI log to Rust backend:", err);
  }
}
