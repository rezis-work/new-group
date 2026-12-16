"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { X, Search, ArrowUpRight, RotateCcw, Compass } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import {
  PROJECTS,
  getAllAvailableUnits,
  USD_TO_GEL,
  type ApartmentUnit,
  type DistrictId,
} from "@/data/projects";
import { TRANSLATIONS } from "@/data/translations";

export function ApartmentFinderDrawer() {
  const { lang, currency, finderOpen, closeFinder } = useAppStore();
  const t = TRANSLATIONS[lang].finder;

  const [district, setDistrict] = useState<DistrictId | "all">("all");
  const [rooms, setRooms] = useState<number | "any">("any");
  const [minArea, setMinArea] = useState<number>(40);
  const [maxBudgetUsd, setMaxBudgetUsd] = useState<number>(360000);
  const [liveUnits, setLiveUnits] = useState<ApartmentUnit[] | null>(null);

  useEffect(() => {
    if (!finderOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeFinder();
    };
    window.addEventListener("keydown", onKey);
    fetch("/api/units", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { units?: ApartmentUnit[] } | null) => {
        if (j?.units) setLiveUnits(j.units);
      })
      .catch(() => {});
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [finderOpen, closeFinder]);

  const fallbackUnits = useMemo(() => getAllAvailableUnits(), []);
  const allUnits = liveUnits ?? fallbackUnits;
  const projectMap = useMemo(
    () => new Map(PROJECTS.map((p) => [p.slug, p])),
    []
  );

  const filtered = useMemo(() => {
    return allUnits
      .filter((u) => {
        const proj = projectMap.get(u.projectSlug);
        if (!proj) return false;
        if (district !== "all" && proj.district !== district) return false;
        if (rooms !== "any" && u.rooms !== rooms) return false;
        if (u.areaSqm < minArea) return false;
        if (u.totalPriceUsd > maxBudgetUsd) return false;
        return true;
      })
      .sort((a, b) => {
        // Prioritize featured flagship units with official Sketchfab models first
        const aHas = a.sketchfabEmbedUrl ? 1 : 0;
        const bHas = b.sketchfabEmbedUrl ? 1 : 0;
        if (aHas !== bHas) return bHas - aHas;
        return a.totalPriceUsd - b.totalPriceUsd;
      });
  }, [allUnits, projectMap, district, rooms, minArea, maxBudgetUsd]);

  const formatMoney = (usd: number) =>
    currency === "GEL"
      ? `₾${Math.round(usd * USD_TO_GEL).toLocaleString()}`
      : `$${Math.round(usd).toLocaleString()}`;

  const reset = () => {
    setDistrict("all");
    setRooms("any");
    setMinArea(40);
    setMaxBudgetUsd(360000);
  };

  if (!finderOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-black/75 backdrop-blur-sm"
        onClick={closeFinder}
      />
      <aside
        data-lenis-prevent
        className="relative w-full max-w-xl bg-[#0A101A] border-l border-white/12 h-full flex flex-col shadow-2xl"
      >
        {/* Header */}
        <div className="p-6 border-b border-white/10 flex items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[10px] font-mono-tech uppercase tracking-[0.2em] text-[#D9B682]">
              <Search className="w-3.5 h-3.5" />
              LIVE INVENTORY • TBILISI
            </div>
            <h2 className="font-display text-xl font-semibold text-white mt-1">
              {t.title}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">{t.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={closeFinder}
            className="p-2 rounded-full bg-white/[0.06] hover:bg-white/15 text-slate-300 cursor-pointer"
            aria-label="Close Finder"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter Controls */}
        <div className="p-5 bg-[#0E1623] border-b border-white/10 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            {/* District */}
            <div>
              <label className="block text-[10px] font-mono-tech uppercase tracking-wider text-slate-400 mb-1.5">
                {t.district}
              </label>
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value as DistrictId | "all")}
                className="w-full px-3 py-2 rounded-lg bg-[#080C12] border border-white/12 text-xs text-white focus:outline-none focus:border-[#D9B682]"
              >
                <option value="all">{t.allDistricts}</option>
                <option value="saburtalo">Saburtalo</option>
                <option value="vake">Vake</option>
                <option value="dighomi">Dighomi</option>
                <option value="vazisubani">Vazisubani</option>
              </select>
            </div>

            {/* Bedrooms */}
            <div>
              <label className="block text-[10px] font-mono-tech uppercase tracking-wider text-slate-400 mb-1.5">
                {t.bedrooms}
              </label>
              <div className="grid grid-cols-5 gap-1">
                {(["any", 1, 2, 3, 4] as const).map((r) => (
                  <button
                    key={String(r)}
                    type="button"
                    onClick={() => setRooms(r)}
                    className={`py-2 rounded-lg text-xs font-mono-tech transition-colors cursor-pointer ${
                      rooms === r
                        ? "bg-[#D9B682] text-[#080C12] font-bold"
                        : "bg-[#080C12] text-slate-300 border border-white/10 hover:border-white/25"
                    }`}
                  >
                    {r === "any" ? "All" : `${r}R`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Sliders */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="flex justify-between text-[11px] font-mono-tech mb-1.5">
                <span className="text-slate-400">{t.minArea}</span>
                <span className="text-[#D9B682]">{minArea} m²+</span>
              </div>
              <input
                type="range"
                min={40}
                max={130}
                step={5}
                value={minArea}
                onChange={(e) => setMinArea(Number(e.target.value))}
                className="w-full arch-slider"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] font-mono-tech mb-1.5">
                <span className="text-slate-400">{t.maxBudget}</span>
                <span className="text-[#D9B682]">{formatMoney(maxBudgetUsd)}</span>
              </div>
              <input
                type="range"
                min={65000}
                max={360000}
                step={5000}
                value={maxBudgetUsd}
                onChange={(e) => setMaxBudgetUsd(Number(e.target.value))}
                className="w-full arch-slider"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <div className="text-xs font-mono-tech text-slate-300">
              <span className="text-[#22C58B] font-bold">{filtered.length}</span>{" "}
              {t.resultsCount}
            </div>
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {t.reset}
            </button>
          </div>
        </div>

        {/* Scrollable Results List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {filtered.slice(0, 40).map((unit) => {
            const proj = projectMap.get(unit.projectSlug)!;
            return (
              <Link
                key={unit.id}
                href={`/projects/${unit.projectSlug}?floor=${unit.floor}&flat=${unit.flatNumber}`}
                onClick={closeFinder}
                className="group block p-4 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/10 hover:border-[#D9B682]/50 transition-all"
              >
                <div className="flex items-center gap-4">
                  <img
                    src={proj.heroImage}
                    alt={proj.title[lang]}
                    className="w-16 h-16 rounded-xl object-cover shrink-0 border border-white/10"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono-tech text-[#D9B682] truncate">
                        {proj.title[lang]}
                      </span>
                      {unit.sketchfabEmbedUrl && (
                        <span className="px-1.5 py-0.5 rounded bg-[#2A8CE6]/20 border border-[#2A8CE6]/40 text-[9px] font-mono-tech text-[#7ec4ff]">
                          3D + SKETCHFAB
                        </span>
                      )}
                    </div>
                    <div className="flex items-baseline justify-between gap-2 mt-1">
                      <div className="font-display text-sm font-semibold text-white">
                        Flat #{unit.flatNumber}{" "}
                        <span className="text-slate-400 font-normal">
                          • Floor {unit.floor}
                        </span>
                      </div>
                      <div className="font-mono-tech text-sm font-bold text-white">
                        {formatMoney(unit.totalPriceUsd)}
                      </div>
                    </div>
                    <div className="flex items-center justify-between mt-1.5 text-[11px] font-mono-tech text-slate-400">
                      <div className="flex items-center gap-3">
                        <span>{unit.areaSqm} m²</span>
                        <span>{unit.rooms}R</span>
                        <span className="inline-flex items-center gap-1">
                          <Compass className="w-3 h-3 text-[#22C58B]" />
                          {unit.orientation}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[#D9B682] group-hover:translate-x-0.5 transition-transform">
                        {t.openIn3D} <ArrowUpRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </aside>
    </div>
  );
}
