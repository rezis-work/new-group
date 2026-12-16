"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowUpRight, Box, MapPin, Navigation } from "lucide-react";
import { PROJECTS, type ProjectData, type ProjectStatus } from "@/data/projects";
import { TRANSLATIONS } from "@/data/translations";
import { useAppStore } from "@/store/useAppStore";
import {
  ParallaxStageReveal,
  ParallaxWatermark,
} from "@/components/ui/ParallaxUI";

const TbilisiMap3D = dynamic(
  () => import("@/components/three/TbilisiMap3D").then((m) => m.TbilisiMap3D),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full bg-[#070b12] flex items-center justify-center text-xs font-mono-tech text-slate-400">
        Loading 3D Tbilisi Topographic Atlas...
      </div>
    ),
  }
);

export function TbilisiAtlasSection() {
  const { lang } = useAppStore();
  const t = TRANSLATIONS[lang].mapSection;
  const [filter, setFilter] = useState<"ALL" | ProjectStatus>("ALL");
  const [selected, setSelected] = useState<ProjectData>(PROJECTS[0]);

  return (
    <section
      id="tbilisi-atlas"
      className="relative py-24 bg-[#080C12] border-t border-white/8 overflow-hidden"
    >
      <ParallaxWatermark text="TBILISI TOPOGRAPHY" direction={-1} />
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Heading + Filter Controls */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-mono-tech uppercase tracking-[0.25em] text-[#2A8CE6]">
              <span className="w-8 h-px bg-[#2A8CE6]" />
              {t.eyebrow}
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white mt-2">
              {t.title}
            </h2>
            <p className="text-sm text-slate-400 mt-2 leading-relaxed">
              {t.subtitle}
            </p>
          </div>

          <div className="inline-flex p-1 rounded-full bg-white/[0.04] border border-white/10 self-start">
            {(
              [
                { id: "ALL", label: t.filterAll },
                { id: "ACTIVE", label: t.filterActive },
                { id: "COMPLETED", label: t.filterCompleted },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setFilter(btn.id)}
                className={`px-4 py-1.5 rounded-full text-xs font-mono-tech transition-all cursor-pointer ${
                  filter === btn.id
                    ? "bg-[#2A8CE6] text-white font-semibold"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        {/* 3D Interactive Geographically Accurate Tbilisi Map Canvas + Overlay Card */}
        <ParallaxStageReveal>
        <div className="relative rounded-3xl overflow-hidden border border-white/12 bg-[#070b12] h-[560px] sm:h-[620px]">
          <TbilisiMap3D
            lang={lang}
            filter={filter}
            selectedSlug={selected.slug}
            onSelectProject={setSelected}
          />

          {/* Top-Left Real Tbilisi Geography Legend */}
          <div className="pointer-events-none absolute top-4 left-4 glass-panel rounded-xl px-3 py-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] sm:text-[11px] font-mono-tech max-w-[calc(100%-138px)] sm:max-w-[90%]">
            <span className="inline-flex items-center gap-1.5 text-slate-200">
              <span className="w-2.5 h-2.5 rounded-full bg-[#2A8CE6] shadow-[0_0_8px_#2A8CE6]" />
              Active (8)
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-400">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-500" />
              Completed (8)
            </span>
            <span className="inline-flex items-center gap-1.5 text-rose-300">
              <span className="w-2 h-2 rounded-full bg-red-500 shadow-[0_0_6px_#ef4444]" />
              Metro
            </span>
            <span className="hidden md:inline-flex items-center gap-1.5 text-[#D9B682]">
              <span>GPS: Mtatsminda TV Tower • Lisi • Tbilisi Sea • Mtkvari</span>
            </span>
          </div>

          {/* Floating Selected Project Architectural Preview Card */}
          <div className="absolute bottom-4 left-4 right-4 sm:right-auto sm:w-[390px] glass-panel-gold rounded-2xl p-4 space-y-3.5">
            <div className="flex gap-3.5 items-center">
              <img
                src={selected.heroImage}
                alt={selected.title[lang]}
                className="w-20 h-20 rounded-xl object-cover shrink-0 border border-white/15"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-[10px] font-mono-tech uppercase">
                  <span
                    className={
                      selected.status === "ACTIVE"
                        ? "text-[#22C58B]"
                        : "text-slate-400"
                    }
                  >
                    ● {selected.status}
                  </span>
                  <span className="text-white/20">•</span>
                  <span className="text-[#D9B682]">{selected.districtLabel[lang]}</span>
                </div>
                <h3 className="font-display text-base font-semibold text-white truncate mt-0.5">
                  {selected.title[lang]}
                </h3>
                <div className="flex items-center gap-1 text-xs text-slate-400 mt-1 truncate">
                  <MapPin className="w-3.5 h-3.5 text-[#D9B682] shrink-0" />
                  <span className="truncate">{selected.address[lang]}</span>
                </div>
              </div>
            </div>

            {/* Nearby Landmarks */}
            {selected.nearbyLandmarks.length > 0 && (
              <div className="pt-2.5 border-t border-white/10">
                <div className="text-[10px] font-mono-tech uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1.5">
                  <Navigation className="w-3 h-3 text-[#2A8CE6]" />
                  {t.nearbyTitle}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selected.nearbyLandmarks.map((lm) => (
                    <span
                      key={lm.label.en}
                      className="px-2.5 py-1 rounded-lg bg-white/[0.05] border border-white/10 text-[11px] text-slate-200"
                    >
                      {lm.label[lang]}{" "}
                      <span className="text-[#D9B682] font-mono-tech">
                        {lm.distance}
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            <Link
              href={`/projects/${selected.slug}`}
              className="w-full py-2.5 px-4 rounded-xl bg-[#D9B682] hover:bg-[#e7c99b] text-[#080C12] text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <Box className="w-4 h-4" />
              <span>{t.openTower}</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
        </ParallaxStageReveal>

        {/* Quick Clickable Site Chips underneath map for accessibility / rapid hopping */}
        <div className="flex gap-2 overflow-x-auto pb-2">
          {PROJECTS.filter((p) => filter === "ALL" || p.status === filter).map((p) => (
            <button
              key={p.slug}
              type="button"
              onClick={() => setSelected(p)}
              className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-mono-tech border transition-all cursor-pointer ${
                selected.slug === p.slug
                  ? "bg-[#D9B682] text-[#080C12] border-[#D9B682] font-bold"
                  : "bg-white/[0.03] text-slate-300 border-white/10 hover:border-white/25"
              }`}
            >
              {p.shortName[lang]}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
