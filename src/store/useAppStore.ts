import { create } from "zustand";
import type { Lang } from "@/data/translations";

export interface ConciergeContext {
  projectSlug?: string;
  projectTitle?: string;
  floor?: number;
  flatNumber?: number;
  areaSqm?: number;
  priceUsd?: number;
  planSummary?: string;
}

export interface AIContext {
  projectSlug?: string;
  projectTitle?: string;
  floor?: number;
  flatNumber?: number;
  initialPrompt?: string;
}

interface AppState {
  lang: Lang;
  currency: "USD" | "GEL";
  /** 0 = morning, 0.5 = golden hour, 1 = night */
  timeOfDay: number;
  conciergeOpen: boolean;
  conciergeContext: ConciergeContext | null;
  finderOpen: boolean;
  aiOpen: boolean;
  aiContext: AIContext | null;

  setLang: (lang: Lang) => void;
  toggleLang: () => void;
  setCurrency: (currency: "USD" | "GEL") => void;
  setTimeOfDay: (t: number) => void;
  openConcierge: (ctx?: ConciergeContext | null) => void;
  closeConcierge: () => void;
  openFinder: () => void;
  closeFinder: () => void;
  openAi: (ctx?: AIContext | null) => void;
  closeAi: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  lang: "en",
  currency: "USD",
  timeOfDay: 0.56,
  conciergeOpen: false,
  conciergeContext: null,
  finderOpen: false,
  aiOpen: false,
  aiContext: null,

  setLang: (lang) => set({ lang }),
  toggleLang: () => set((s) => ({ lang: s.lang === "en" ? "ka" : "en" })),
  setCurrency: (currency) => set({ currency }),
  setTimeOfDay: (timeOfDay) => set({ timeOfDay }),
  openConcierge: (ctx = null) =>
    set({
      conciergeOpen: true,
      conciergeContext: ctx ?? null,
      finderOpen: false,
      aiOpen: false,
    }),
  closeConcierge: () => set({ conciergeOpen: false }),
  openFinder: () =>
    set({ finderOpen: true, conciergeOpen: false, aiOpen: false }),
  closeFinder: () => set({ finderOpen: false }),
  openAi: (ctx = null) =>
    set({
      aiOpen: true,
      aiContext: ctx ?? null,
      conciergeOpen: false,
      finderOpen: false,
    }),
  closeAi: () => set({ aiOpen: false }),
}));
