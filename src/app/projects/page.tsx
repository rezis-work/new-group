"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  ArrowUpRight,
  Box,
  Layers,
  Car,
  SlidersHorizontal,
  MapPin,
} from "lucide-react";
import {
  PROJECTS,
  USD_TO_GEL,
  type DistrictId,
  type ProjectStatus,
} from "@/data/projects";
import { TRANSLATIONS } from "@/data/translations";
import { useAppStore } from "@/store/useAppStore";

export default function ProjectsPage() {
  const { lang, currency, openFinder } = useAppStore();
  const t = TRANSLATIONS[lang].projectsSection;

  const [statusFilter, setStatusFilter] = useState<"ALL" | ProjectStatus>("ALL");
  const [districtFilter, setDistrictFilter] = useState<"ALL" | DistrictId>("ALL");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    return PROJECTS.filter((p) => {
      if (statusFilter !== "ALL" && p.status !== statusFilter) return false;
      if (districtFilter !== "ALL" && p.district !== districtFilter) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        const hay = `${p.title.en} ${p.title.ka} ${p.address.en} ${p.districtLabel.en}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [statusFilter, districtFilter, query]);

  const formatSqmPrice = (usd: number) =>
    currency === "GEL"
      ? `₾${Math.round(usd * USD_TO_GEL).toLocaleString()}/m²`
      : `$${usd.toLocaleString()}/m²`;

  return (
    <div className="min-h-screen pt-28 pb-24 arch-grid-bg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Page Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-white/10">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-mono-tech uppercase tracking-[0.25em] text-[#D9B682]">
              <span className="w-8 h-px bg-[#D9B682]" />
              {t.eyebrow}
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-semibold text-white">
              {t.title}
            </h1>
          </div>

          <button
            type="button"
            onClick={openFinder}
            className="inline-flex items-center gap-2.5 px-5 py-3 rounded-full bg-[#D9B682] hover:bg-[#e5c798] text-[#080C12] font-semibold text-xs uppercase tracking-wider self-start lg:self-auto transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>{TRANSLATIONS[lang].nav.finder}</span>
          </button>
        </div>

        {/* Filter Bar */}
        <div className="glass-panel rounded-2xl p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {(["ALL", "ACTIVE", "COMPLETED"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3.5 py-2 rounded-xl text-xs font-mono-tech uppercase transition-all cursor-pointer ${
                  statusFilter === st
                    ? "bg-[#D9B682] text-[#080C12] font-bold"
                    : "bg-white/[0.04] text-slate-300 hover:text-white border border-white/10"
                }`}
              >
                {st === "ALL"
                  ? `All (${PROJECTS.length})`
                  : st === "ACTIVE"
                    ? `${t.activeBadge} (8)`
                    : `${t.completedBadge} (8)`}
              </button>
            ))}

            <select
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value as "ALL" | DistrictId)}
              className="px-3.5 py-2 rounded-xl bg-[#080C12] border border-white/12 text-xs font-mono-tech text-slate-200 focus:outline-none focus:border-[#D9B682]"
            >
              <option value="ALL">All Tbilisi Districts</option>
              <option value="saburtalo">Saburtalo</option>
              <option value="vake">Vake</option>
              <option value="dighomi">Dighomi</option>
              <option value="vazisubani">Vazisubani</option>
              <option value="didube">Didube / Center</option>
            </select>
          </div>

          <div className="relative md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search street, district, project..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#080C12] border border-white/12 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#D9B682]"
            />
          </div>
        </div>

        {/* Projects Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((project) => (
            <Link
              key={project.slug}
              href={`/projects/${project.slug}`}
              className="group rounded-2xl overflow-hidden bg-[#0D1420] border border-white/10 hover:border-[#D9B682]/50 transition-all flex flex-col justify-between shadow-xl"
            >
              <div>
                <div className="relative h-60 overflow-hidden bg-[#121c2c]">
                  <img
                    src={project.heroImage}
                    alt={project.title[lang]}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0D1420] via-transparent to-transparent" />
                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-mono-tech uppercase backdrop-blur-md border ${
                        project.status === "ACTIVE"
                          ? "bg-[#22C58B]/20 text-[#6ee7b7] border-[#22C58B]/45"
                          : "bg-slate-900/80 text-slate-300 border-white/15"
                      }`}
                    >
                      {project.status === "ACTIVE" ? t.activeBadge : t.completedBadge}
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-[#080C12]/80 backdrop-blur-md text-[10px] font-mono-tech text-[#D9B682] border border-white/10">
                      {project.districtLabel[lang]}
                    </span>
                  </div>
                </div>

                <div className="p-5 space-y-2.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-mono-tech text-slate-400">
                    <MapPin className="w-3.5 h-3.5 text-[#D9B682] shrink-0" />
                    <span className="truncate">{project.address[lang]}</span>
                  </div>
                  <h2 className="font-display text-lg font-semibold text-white group-hover:text-[#D9B682] transition-colors">
                    {project.title[lang]}
                  </h2>
                  <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                    {project.description[lang]}
                  </p>
                </div>
              </div>

              <div className="px-5 pb-5 pt-3 space-y-3">
                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/8 text-[11px] font-mono-tech">
                  <div className="flex items-center gap-1 text-slate-300">
                    <Layers className="w-3.5 h-3.5 text-[#2A8CE6]" />
                    {project.floors}F
                  </div>
                  <div className="flex items-center gap-1 text-slate-300">
                    <Car className="w-3.5 h-3.5 text-slate-400" />
                    {project.parkingSpaces}
                  </div>
                  <div className="text-right text-[#D9B682] font-semibold">
                    {project.status === "ACTIVE"
                      ? formatSqmPrice(project.priceFromPerSqmUsd)
                      : "Delivered"}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] font-mono-tech text-slate-400">
                    <span>{project.endDate}</span>
                    <span>
                      {project.soldPercentage}% {t.sold}
                    </span>
                  </div>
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

                <div className="pt-1 flex items-center justify-between text-xs font-semibold text-white group-hover:text-[#D9B682]">
                  <span className="inline-flex items-center gap-1.5">
                    <Box className="w-3.5 h-3.5 text-[#D9B682]" />
                    {t.inspect3D}
                  </span>
                  <ArrowUpRight className="w-4 h-4" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
