"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowUpRight,
  Box,
  Compass,
  Layers,
  Sparkles,
  Eye,
  Building2,
} from "lucide-react";
import {
  PROJECTS,
  getProjectInventory,
  USD_TO_GEL,
  type ApartmentUnit,
} from "@/data/projects";
import { useAppStore } from "@/store/useAppStore";
import {
  ParallaxStageReveal,
  ParallaxWatermark,
} from "@/components/ui/ParallaxUI";
import type {
  FinishMode,
  ApartmentCameraMode,
} from "@/components/three/ApartmentCutaway3D";

const HomeApartmentStage = dynamic(
  () =>
    import("@/components/three/HomeApartmentStage").then(
      (m) => m.HomeApartmentStage
    ),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full bg-[#070b12] flex items-center justify-center text-xs font-mono-tech text-slate-400">
        Loading 3D Single-Apartment Studio...
      </div>
    ),
  }
);

export function SignatureResidencesSection() {
  const { lang, currency, timeOfDay, openConcierge } = useAppStore();

  // Build curated signature single-apartment showcase (prioritizing official Sketchfab/Render flats)
  const fallbackSignatureUnits = useMemo(() => {
    const univ = getProjectInventory("universiteti");
    const pali = getProjectInventory("paliashvili");
    const nutsu = getProjectInventory("nucubidze4");
    const vazi = getProjectInventory("vazisubani");
    const digo = getProjectInventory("digomi2025");

    const picks = [
      univ.find((u) => u.floor === 19 && u.flatNumber === 159),
      univ.find((u) => u.floor === 19 && u.flatNumber === 166),
      pali.find((u) => u.floor === 4 && u.flatNumber === 10),
      nutsu.find((u) => u.status === "AVAILABLE" && u.rooms >= 3),
      vazi.find((u) => u.status === "AVAILABLE" && u.rooms >= 2),
      digo.find((u) => u.status === "AVAILABLE"),
    ].filter(Boolean) as ApartmentUnit[];

    return picks;
  }, []);

  const [liveUnitsMap, setLiveUnitsMap] = useState<Map<string, ApartmentUnit>>(
    new Map()
  );

  // Sync live status & prices from SQLite backend so /admin edits reflect right on homepage
  useEffect(() => {
    fetch("/api/units", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { units?: ApartmentUnit[] } | null) => {
        if (j?.units) {
          setLiveUnitsMap(new Map(j.units.map((u) => [u.id, u])));
        }
      })
      .catch(() => {});
  }, []);

  const signatureUnits = useMemo(
    () =>
      fallbackSignatureUnits.map((u) => liveUnitsMap.get(u.id) ?? u),
    [fallbackSignatureUnits, liveUnitsMap]
  );

  const [selectedId, setSelectedId] = useState<string>(
    signatureUnits[0]?.id ?? "universiteti-19-159"
  );
  const [viewTab, setViewTab] = useState<
    "cutaway" | "floorplate" | "render" | "sketchfab"
  >("cutaway");
  const [finish, setFinish] = useState<FinishMode>("furnished");
  const [camMode, setCamMode] = useState<ApartmentCameraMode>("dollhouse");

  const activeUnit =
    signatureUnits.find((u) => u.id === selectedId) ?? signatureUnits[0];
  const activeProject =
    PROJECTS.find((p) => p.slug === activeUnit.projectSlug) ?? PROJECTS[0];

  const floorUnits = useMemo(
    () =>
      getProjectInventory(activeUnit.projectSlug).filter(
        (u) => u.floor === activeUnit.floor
      ),
    [activeUnit.projectSlug, activeUnit.floor]
  );

  const formatMoney = (usd: number) =>
    currency === "GEL"
      ? `₾${Math.round(usd * USD_TO_GEL).toLocaleString()}`
      : `$${Math.round(usd).toLocaleString()}`;

  const monthly0Pct = Math.round((activeUnit.totalPriceUsd * 0.8) / 24);

  return (
    <section
      id="residences-3d"
      className="relative py-24 bg-[#060A10] border-t border-white/8 overflow-hidden"
    >
      {/* Subtle radial warm architectural glow + drifting parallax watermark */}
      <div className="pointer-events-none absolute -top-24 right-1/4 w-[520px] h-[520px] rounded-full bg-[#D9B682]/5 blur-[130px]" />
      <ParallaxWatermark text="SINGLE RESIDENCES 3D" direction={1} />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="max-w-2xl space-y-2.5">
            <div className="inline-flex items-center gap-2 text-xs font-mono-tech uppercase tracking-[0.25em] text-[#D9B682]">
              <span className="w-8 h-px bg-[#D9B682]" />
              {lang === "en"
                ? "LIVE 3D APARTMENTS & SINGLE-RESIDENCE STUDIO"
                : "ინტერაქტიული 3D ბინების სტუდია"}
            </div>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-semibold text-white leading-tight">
              {lang === "en"
                ? "Step Inside Any Single Apartment in Real-Time 3D"
                : "დაათვალიერეთ კონკრეტული ბინები რეალურ 3D-ში"}
            </h2>
            <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
              {lang === "en"
                ? "Inspect our signature floor plates and furnished 3D cutaways right here—switch between White Frame, Green Frame, and Turnkey Furnished, or view New Group's official renders and Sketchfab models."
                : "შეამოწმეთ სართულის 3D გეგმარება და ბინის ინტერიერი პირდაპირ მთავარ გვერდზე — შეცვალეთ კონდიცია თეთრი, მწვანე ან ავეჯით მოწყობილი ვარიანტით."}
            </p>
          </div>

          <Link
            href={`/projects/${activeProject.slug}?floor=${activeUnit.floor}&flat=${activeUnit.flatNumber}`}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-full glass-panel hover:border-[#D9B682]/60 text-xs font-mono-tech uppercase tracking-wider text-white self-start lg:self-auto transition-all"
          >
            <Box className="w-4 h-4 text-[#D9B682]" />
            <span>
              {lang === "en" ? "Open Full 3D Tower" : "სრული 3D კორპუსი"}
            </span>
            <ArrowUpRight className="w-4 h-4 text-[#D9B682]" />
          </Link>
        </div>

        {/* Curated Single-Apartment Selector Rail */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {signatureUnits.map((unit) => {
            const proj = PROJECTS.find((p) => p.slug === unit.projectSlug)!;
            const active = unit.id === activeUnit.id;
            return (
              <button
                key={unit.id}
                type="button"
                onClick={() => {
                  setSelectedId(unit.id);
                  if (viewTab === "sketchfab" && !unit.sketchfabEmbedUrl) {
                    setViewTab("cutaway");
                  }
                }}
                className={`text-left p-3 rounded-2xl border transition-all cursor-pointer ${
                  active
                    ? "glass-panel-gold border-[#D9B682] scale-[1.01]"
                    : "bg-white/[0.03] border-white/10 hover:border-white/25"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-mono-tech text-[#D9B682] truncate">
                    {proj.shortName[lang]}
                  </span>
                  {unit.sketchfabEmbedUrl && (
                    <span className="w-2 h-2 rounded-full bg-[#2A8CE6] shrink-0" title="Official Sketchfab 3D + Render" />
                  )}
                </div>
                <div className="font-display text-sm font-semibold text-white mt-1">
                  Flat #{unit.flatNumber}
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono-tech text-slate-400 mt-1">
                  <span>
                    F{unit.floor} • {unit.rooms}R
                  </span>
                  <span className="text-slate-200">{unit.areaSqm}m²</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Main Split Studio: 65% Interactive 3D Stage + 35% Single-Apartment Specs Card */}
        <ParallaxStageReveal>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* LEFT 8 COLS: 3D SINGLE APARTMENT / FLOOR PLATE / OFFICIAL MEDIA STAGE */}
          <div className="lg:col-span-8 relative rounded-3xl overflow-hidden border border-white/12 bg-[#070b12] min-h-[500px] sm:min-h-[580px] flex flex-col">
            {/* Top Mode Switcher Bar */}
            <div className="relative z-20 px-4 py-3 bg-[#0A1019]/92 backdrop-blur-xl border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex p-1 rounded-xl bg-white/[0.04] border border-white/10 gap-1 flex-wrap">
                <button
                  type="button"
                  onClick={() => setViewTab("cutaway")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono-tech transition-colors cursor-pointer ${
                    viewTab === "cutaway"
                      ? "bg-[#D9B682] text-[#080C12] font-bold"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  3D Single Apartment
                </button>
                <button
                  type="button"
                  onClick={() => setViewTab("floorplate")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono-tech transition-colors cursor-pointer ${
                    viewTab === "floorplate"
                      ? "bg-[#D9B682] text-[#080C12] font-bold"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  3D Floor Plate (F{activeUnit.floor})
                </button>
                <button
                  type="button"
                  onClick={() => setViewTab("render")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono-tech transition-colors cursor-pointer ${
                    viewTab === "render"
                      ? "bg-[#D9B682] text-[#080C12] font-bold"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  Official Render
                </button>
                {activeUnit.sketchfabEmbedUrl && (
                  <button
                    type="button"
                    onClick={() => setViewTab("sketchfab")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono-tech transition-colors cursor-pointer ${
                      viewTab === "sketchfab"
                        ? "bg-[#2A8CE6] text-white font-bold"
                        : "text-[#7ec4ff] hover:text-white"
                    }`}
                  >
                    Sketchfab 3D
                  </button>
                )}
              </div>

              {viewTab === "cutaway" && (
                <div className="inline-flex p-1 rounded-xl bg-white/[0.04] border border-white/10 gap-1">
                  {(["dollhouse", "interior"] as const).map((cm) => (
                    <button
                      key={cm}
                      type="button"
                      onClick={() => setCamMode(cm)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-mono-tech cursor-pointer ${
                        camMode === cm
                          ? "bg-white/15 text-white font-semibold"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      {cm === "dollhouse" ? "Dollhouse" : "Eye-Level"}
                    </button>
                  ))}
                </div>
              )}

              {viewTab === "sketchfab" && activeUnit.sketchfabEmbedUrl && (
                <a
                  href={activeUnit.sketchfabEmbedUrl.replace("/embed", "")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] font-mono-tech text-[#7ec4ff] hover:text-white underline underline-offset-4"
                >
                  Fullscreen ↗
                </a>
              )}
            </div>

            {/* Stage Canvas / Media Body (Keep WebGL Canvas mounted for instant tab switching & zero portal unmount errors) */}
            <div className="relative flex-1 min-h-[440px]">
              <div
                className={
                  viewTab === "cutaway" || viewTab === "floorplate"
                    ? "w-full h-full min-h-[460px]"
                    : "w-full h-full min-h-[460px] opacity-0 pointer-events-none"
                }
              >
                <HomeApartmentStage
                  mode={viewTab === "floorplate" ? "floorplate" : "cutaway"}
                  unit={activeUnit}
                  floorUnits={floorUnits}
                  finish={finish}
                  cameraMode={camMode}
                  timeOfDay={timeOfDay}
                  onSelectFloorUnit={(clicked) => {
                    if (signatureUnits.some((s) => s.id === clicked.id)) {
                      setSelectedId(clicked.id);
                    }
                    setViewTab("cutaway");
                  }}
                />
              </div>

              {viewTab === "render" && (
                <div className="absolute inset-0 z-10 w-full h-full flex flex-col items-center justify-center p-6 bg-[#090f18]">
                  <img
                    src={activeUnit.officialRenderUrl ?? activeProject.heroImage}
                    alt={`Flat #${activeUnit.flatNumber} Architectural Render`}
                    className="max-h-[430px] max-w-full object-contain rounded-2xl border border-white/15 shadow-2xl"
                  />
                  <div className="mt-3 text-xs font-mono-tech text-slate-400">
                    {activeUnit.officialRenderUrl
                      ? `Official New Group Furnished Plan • Flat #${activeUnit.flatNumber} (${activeUnit.areaSqm} m²)`
                      : `Official Building Render • ${activeProject.title[lang]}`}
                  </div>
                </div>
              )}

              {viewTab === "sketchfab" && activeUnit.sketchfabEmbedUrl && (
                <div className="absolute inset-0 z-10 w-full h-full bg-[#070b12]">
                  <iframe
                    title={`Sketchfab Flat #${activeUnit.flatNumber}`}
                    src={`${activeUnit.sketchfabEmbedUrl}?autostart=1&ui_theme=dark&ui_infos=0`}
                    className="w-full h-full border-0 block"
                    allow="autoplay; fullscreen"
                    allowFullScreen
                  />
                </div>
              )}

              {/* Bottom Finish Switcher Pill (White / Green / Furnished) */}
              {viewTab === "cutaway" && (
                <div className="absolute bottom-4 left-4 right-4 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
                  <div className="pointer-events-auto glass-panel-gold rounded-xl p-1 flex items-center gap-1">
                    {(
                      [
                        { id: "white", label: "White Frame" },
                        { id: "green", label: "Green Frame" },
                        { id: "furnished", label: "Turnkey Furnished" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setFinish(opt.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-mono-tech transition-all cursor-pointer ${
                          finish === opt.id
                            ? "bg-[#D9B682] text-[#080C12] font-bold"
                            : "text-slate-300 hover:text-white"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <div className="hidden sm:inline-flex items-center gap-1.5 glass-panel px-3 py-1.5 rounded-xl text-[10px] font-mono-tech text-slate-300">
                    <Eye className="w-3.5 h-3.5 text-[#D9B682]" />
                    <span>Drag to Orbit • Scroll to Zoom</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT 4 COLS: SINGLE-APARTMENT INTELLIGENCE & CONVERSION CARD */}
          <div className="lg:col-span-4 glass-panel-gold rounded-3xl p-6 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[10px] font-mono-tech uppercase tracking-[0.2em] text-[#D9B682]">
                    {activeProject.title[lang]}
                  </div>
                  <h3 className="font-display text-2xl font-semibold text-white mt-0.5">
                    Flat #{activeUnit.flatNumber}
                  </h3>
                  <div className="flex items-center gap-2 text-xs text-slate-400 mt-1">
                    <Layers className="w-3.5 h-3.5 text-[#2A8CE6]" />
                    <span>
                      Floor {activeUnit.floor} of {activeProject.floors}
                    </span>
                    <span>•</span>
                    <Compass className="w-3.5 h-3.5 text-[#D9B682]" />
                    <span>{activeUnit.orientation}</span>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full text-[10px] font-mono-tech font-bold bg-[#22C58B]/20 text-[#6ee7b7] border border-[#22C58B]/40">
                  {activeUnit.status}
                </span>
              </div>

              {/* Authentic Building Thumbnail Strip */}
              <div className="relative h-28 rounded-2xl overflow-hidden border border-white/12">
                <img
                  src={activeUnit.officialRenderUrl ?? activeProject.heroImage}
                  alt={activeProject.title[lang]}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#080C12]/90 via-transparent to-transparent" />
                <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px] font-mono-tech">
                  <span className="text-white font-semibold">
                    {activeUnit.viewLabel[lang]}
                  </span>
                  <span className="text-[#D9B682]">
                    {activeProject.deliveryCondition.replace("_", " ")}
                  </span>
                </div>
              </div>

              {/* Detailed Area & Room Breakdown */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
                  <div className="font-mono-tech text-base font-bold text-white">
                    {activeUnit.areaSqm}m²
                  </div>
                  <div className="text-[10px] uppercase text-slate-400">Total</div>
                </div>
                <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
                  <div className="font-mono-tech text-base font-bold text-white">
                    {activeUnit.livingSqm}m²
                  </div>
                  <div className="text-[10px] uppercase text-slate-400">Living</div>
                </div>
                <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
                  <div className="font-mono-tech text-base font-bold text-[#D9B682]">
                    {activeUnit.balconySqm}m²
                  </div>
                  <div className="text-[10px] uppercase text-slate-400">Balcony</div>
                </div>
              </div>

              {/* Price & 0% Installment Estimate */}
              <div className="p-4 rounded-2xl bg-[#080C12]/80 border border-[#D9B682]/30 space-y-1.5">
                <div className="flex items-baseline justify-between">
                  <span className="text-[11px] font-mono-tech text-slate-400">
                    {formatMoney(activeUnit.pricePerSqmUsd)}/m²
                  </span>
                  <span className="font-display text-2xl font-bold text-[#D9B682]">
                    {formatMoney(activeUnit.totalPriceUsd)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs font-mono-tech pt-1.5 border-t border-white/10">
                  <span className="text-slate-400">0% Internal (20% down)</span>
                  <span className="text-[#22C58B] font-bold">
                    {formatMoney(monthly0Pct)}/mo
                  </span>
                </div>
              </div>
            </div>

            {/* Dual Conversion CTAs */}
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() =>
                  openConcierge({
                    projectSlug: activeProject.slug,
                    projectTitle: activeProject.title[lang],
                    floor: activeUnit.floor,
                    flatNumber: activeUnit.flatNumber,
                    areaSqm: activeUnit.areaSqm,
                    priceUsd: activeUnit.totalPriceUsd,
                    planSummary: `0% Developer Installment • 20% down • 24m (${formatMoney(monthly0Pct)}/mo)`,
                  })
                }
                className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-[#D9B682] to-[#c49c64] hover:brightness-110 text-[#080C12] font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#D9B682]/20 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Reserve Flat #{activeUnit.flatNumber}</span>
              </button>

              <Link
                href={`/projects/${activeProject.slug}?floor=${activeUnit.floor}&flat=${activeUnit.flatNumber}`}
                className="w-full py-3 px-4 rounded-xl bg-white/[0.06] hover:bg-white/12 border border-white/12 text-white text-xs font-mono-tech uppercase tracking-wider flex items-center justify-center gap-2 transition-colors"
              >
                <Building2 className="w-4 h-4 text-[#2A8CE6]" />
                <span>Open Payment Calculator & Tower</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
        </ParallaxStageReveal>
      </div>
    </section>
  );
}
