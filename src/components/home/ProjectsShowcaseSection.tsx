"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Box, MapPin, Layers, Car } from "lucide-react";
import { PROJECTS, USD_TO_GEL, type ProjectStatus } from "@/data/projects";
import { TRANSLATIONS } from "@/data/translations";
import { useAppStore } from "@/store/useAppStore";
import { ParallaxCard3D, ParallaxWatermark } from "@/components/ui/ParallaxUI";

export function ProjectsShowcaseSection() {
  const { lang, currency } = useAppStore();
  const t = TRANSLATIONS[lang].projectsSection;
  const [tab, setTab] = useState<"ACTIVE" | "COMPLETED">("ACTIVE");

  const flagship = PROJECTS[0];
  const filtered = PROJECTS.filter((p) => p.status === tab);

  const formatSqmPrice = (usd: number) =>
    currency === "GEL"
      ? `₾${Math.round(usd * USD_TO_GEL).toLocaleString()}/m²`
      : `$${usd.toLocaleString()}/m²`;

  return (
    <section
      id="portfolio-3d"
      className="relative py-24 bg-[#070B11] border-t border-white/8 overflow-hidden"
    >
      <ParallaxWatermark text="ARCHITECTURAL PORTFOLIO" direction={-1} />
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Header + Status Switcher */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-mono-tech uppercase tracking-[0.25em] text-[#D9B682]">
              <span className="w-8 h-px bg-[#D9B682]" />
              {t.eyebrow}
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white mt-2">
              {t.title}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex p-1 rounded-full bg-white/[0.04] border border-white/10">
              {(["ACTIVE", "COMPLETED"] as ProjectStatus[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setTab(st)}
                  className={`px-4 py-1.5 rounded-full text-xs font-mono-tech uppercase tracking-wider transition-all cursor-pointer ${
                    tab === st
                      ? "bg-[#D9B682] text-[#080C12] font-bold"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  {st === "ACTIVE" ? `${t.activeBadge} (8)` : `${t.completedBadge} (8)`}
                </button>
              ))}
            </div>

            <Link
              href="/projects"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/[0.05] hover:bg-white/10 border border-white/12 text-xs font-medium text-white transition-colors"
            >
              <span>{t.viewAll}</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#D9B682]" />
            </Link>
          </div>
        </div>

        {/* Flagship Spotlight Card with 3D Tilt & Specular Glare */}
        {tab === "ACTIVE" && (
          <ParallaxCard3D className="rounded-3xl">
          <Link
            href={`/projects/${flagship.slug}`}
            className="group relative block rounded-3xl overflow-hidden border border-[#D9B682]/35 bg-[#0d1420] shadow-2xl"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-7 relative min-h-[300px] sm:min-h-[380px] overflow-hidden">
                <img
                  src={flagship.heroImage}
                  alt={flagship.title[lang]}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-[#0d1420]/90 hidden lg:block" />
                <div className="absolute top-4 left-4 flex items-center gap-2">
                  <span className="px-3 py-1 rounded-full bg-[#22C58B]/20 backdrop-blur-md border border-[#22C58B]/50 text-[#6ee7b7] text-[10px] font-mono-tech uppercase tracking-widest">
                    FLAGSHIP • {t.activeBadge}
                  </span>
                  <span className="px-3 py-1 rounded-full bg-[#080C12]/80 backdrop-blur-md border border-white/15 text-[#D9B682] text-[10px] font-mono-tech uppercase">
                    3D + SKETCHFAB READY
                  </span>
                </div>
              </div>

              <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs font-mono-tech text-slate-400">
                    <MapPin className="w-3.5 h-3.5 text-[#D9B682]" />
                    <span>{flagship.address[lang]}</span>
                  </div>
                  <h3 className="font-display text-2xl sm:text-3xl font-semibold text-white group-hover:text-[#D9B682] transition-colors">
                    {flagship.title[lang]}
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {flagship.description[lang]}
                  </p>
                </div>

                <div className="space-y-5">
                  {/* Telemetry Row */}
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="p-3 rounded-xl bg-white/[0.04] border border-white/8">
                      <div className="font-mono-tech text-lg font-bold text-white">
                        {flagship.floors}
                      </div>
                      <div className="text-[10px] uppercase tracking-wider text-slate-400">
                        {t.floors}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-white/[0.04] border border-white/8">
                      <div className="font-mono-tech text-lg font-bold text-white">
                        {flagship.flats}
                      </div>
                      <div className="text-[10px] uppercase tracking-wider text-slate-400">
                        {t.flats}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-white/[0.04] border border-white/8">
                      <div className="font-mono-tech text-lg font-bold text-[#D9B682]">
                        {formatSqmPrice(flagship.priceFromPerSqmUsd)}
                      </div>
                      <div className="text-[10px] uppercase tracking-wider text-slate-400">
                        {t.from}
                      </div>
                    </div>
                  </div>

                  {/* Sold Progress Bar */}
                  <div>
                    <div className="flex justify-between text-xs font-mono-tech mb-1.5">
                      <span className="text-slate-400">
                        {flagship.endDate} • {flagship.deliveryCondition.replace("_", " ")}
                      </span>
                      <span className="text-[#D9B682] font-semibold">
                        {flagship.soldPercentage}% {t.sold}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#2A8CE6] to-[#D9B682]"
                        style={{ width: `${flagship.soldPercentage}%` }}
                      />
                    </div>
                  </div>

                  <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#D9B682]">
                    <Box className="w-4 h-4" />
                    <span>{t.inspect3D}</span>
                    <ArrowUpRight className="w-4 h-4 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                  </div>
                </div>
              </div>
            </div>
          </Link>
          </ParallaxCard3D>
        )}

        {/* Portfolio Grid with 3D Perspective Cursor Tilt */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered
            .filter((p) => !(tab === "ACTIVE" && p.slug === flagship.slug))
            .map((project) => (
              <ParallaxCard3D key={project.slug} className="rounded-2xl">
              <Link
                href={`/projects/${project.slug}`}
                className="group h-full rounded-2xl overflow-hidden bg-[#0E1522] border border-white/10 hover:border-[#D9B682]/45 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-56 overflow-hidden bg-[#121c2c]">
                    <img
                      src={project.heroImage}
                      alt={project.title[lang]}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0E1522] via-transparent to-transparent" />
                    <div className="absolute top-3 left-3 flex items-center gap-2">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-mono-tech uppercase tracking-wider backdrop-blur-md border ${
                          project.status === "ACTIVE"
                            ? "bg-[#22C58B]/20 text-[#6ee7b7] border-[#22C58B]/45"
                            : "bg-slate-900/80 text-slate-300 border-white/15"
                        }`}
                      >
                        {project.status === "ACTIVE" ? t.activeBadge : t.completedBadge}
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-[#080C12]/75 backdrop-blur-md text-[10px] font-mono-tech text-slate-200 border border-white/10">
                        {project.districtLabel[lang]}
                      </span>
                    </div>
                    <div className="absolute top-3 right-3 w-8 h-8 rounded-full bg-[#080C12]/80 group-hover:bg-[#D9B682] text-white group-hover:text-[#080C12] flex items-center justify-center transition-colors">
                      <ArrowUpRight className="w-4 h-4" />
                    </div>
                  </div>

                  <div className="p-5 space-y-2.5">
                    <div className="text-[11px] font-mono-tech text-slate-400">
                      {project.endDate} • {project.address[lang]}
                    </div>
                    <h3 className="font-display text-lg font-semibold text-white group-hover:text-[#D9B682] transition-colors">
                      {project.title[lang]}
                    </h3>
                    <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                      {project.tagline[lang]}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-2 space-y-3">
                  <div className="flex items-center justify-between text-[11px] font-mono-tech text-slate-300 pt-3 border-t border-white/8">
                    <span className="inline-flex items-center gap-1">
                      <Layers className="w-3.5 h-3.5 text-[#2A8CE6]" />
                      {project.floors}F
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Car className="w-3.5 h-3.5 text-slate-400" />
                      {project.parkingSpaces}
                    </span>
                    <span className="text-[#D9B682] font-semibold">
                      {project.status === "ACTIVE"
                        ? formatSqmPrice(project.priceFromPerSqmUsd)
                        : "100% Sold"}
                    </span>
                  </div>

                  {/* Mini Progress Bar */}
                  <div className="h-1 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        project.status === "ACTIVE"
                          ? "bg-gradient-to-r from-[#2A8CE6] to-[#D9B682]"
                          : "bg-slate-500"
                      }`}
                      style={{ width: `${project.soldPercentage}%` }}
                    />
                  </div>
                </div>
              </Link>
              </ParallaxCard3D>
            ))}
        </div>
      </div>
    </section>
  );
}
