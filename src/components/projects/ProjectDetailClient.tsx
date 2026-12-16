"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Box,
  ChevronRight,
  Compass,
  Eye,
  Images,
  Layers,
  MapPin,
  Sparkles,
  Sun,
  Moon,
  X,
  Check,
  Calculator,
  Building2,
  Bot,
  Cpu,
  TrendingUp,
} from "lucide-react";
import type { ProjectBriefResult } from "@/lib/ai/agentGraph";
import {
  getProjectInventory,
  USD_TO_GEL,
  type ApartmentUnit,
  type ProjectData,
} from "@/data/projects";
import { TRANSLATIONS } from "@/data/translations";
import { useAppStore } from "@/store/useAppStore";
import type {
  InspectorStage,
  TowerCameraPreset,
} from "@/components/three/ProjectInspectorCanvas";
import type {
  FinishMode,
  ApartmentCameraMode,
} from "@/components/three/ApartmentCutaway3D";

const ProjectInspectorCanvas = dynamic(
  () =>
    import("@/components/three/ProjectInspectorCanvas").then(
      (m) => m.ProjectInspectorCanvas
    ),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full bg-[#070b12] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-slate-400">
          <div className="w-9 h-9 rounded-full border-2 border-[#D9B682]/30 border-t-[#D9B682] animate-spin" />
          <span className="text-xs font-mono-tech uppercase tracking-widest">
            Loading Interactive 3D Architecture...
          </span>
        </div>
      </div>
    ),
  }
);

export function ProjectDetailClient({ project: initialProject }: { project: ProjectData }) {
  const searchParams = useSearchParams();
  const { lang, currency, timeOfDay, setTimeOfDay, openConcierge, openAi } =
    useAppStore();
  const t = TRANSLATIONS[lang].inspector;
  const tp = TRANSLATIONS[lang].projectsSection;

  const [project, setProject] = useState<ProjectData>(initialProject);
  const [aiBrief, setAiBrief] = useState<ProjectBriefResult | null>(null);
  const fallbackInventory = useMemo(
    () => getProjectInventory(initialProject.slug),
    [initialProject.slug]
  );
  const [liveInventory, setLiveInventory] = useState<ApartmentUnit[] | null>(null);
  const inventory = liveInventory ?? fallbackInventory;

  // Fetch LangGraph AI Architectural & Investment Brief for THIS project
  useEffect(() => {
    let active = true;
    fetch(`/api/ai/project-brief/${initialProject.slug}?lang=${lang}`, {
      cache: "no-store",
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: ProjectBriefResult | null) => {
        if (active && j) setAiBrief(j);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [initialProject.slug, lang]);

  // Sync real-time inventory & pricing from SQLite backend
  useEffect(() => {
    let active = true;
    fetch(`/api/projects/${initialProject.slug}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { project?: ProjectData; units?: ApartmentUnit[] } | null) => {
        if (!active || !j) return;
        if (j.project) setProject(j.project);
        if (j.units && j.units.length > 0) setLiveInventory(j.units);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [initialProject.slug]);

  // 3-Stage State Machine
  const [stage, setStage] = useState<InspectorStage>("tower");
  const [xrayMode, setXrayMode] = useState<boolean>(project.status === "ACTIVE");
  const [cameraPreset, setCameraPreset] = useState<TowerCameraPreset>("facade");
  const [hoveredFloor, setHoveredFloor] = useState<number | null>(null);
  const [selectedFloor, setSelectedFloor] = useState<number | null>(null);
  const [hoveredUnit, setHoveredUnit] = useState<ApartmentUnit | null>(null);
  const [selectedUnit, setSelectedUnit] = useState<ApartmentUnit | null>(null);

  // Stage 3 Hybrid Media Switcher
  const [unitTab, setUnitTab] = useState<"our3d" | "render" | "sketchfab">("our3d");
  const [finishMode, setFinishMode] = useState<FinishMode>("furnished");
  const [apartmentCam, setApartmentCam] = useState<ApartmentCameraMode>("dollhouse");

  // Official Renders Lightbox
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [galleryIdx, setGalleryIdx] = useState(0);

  // Payment Calculator State
  const [downPaymentPct, setDownPaymentPct] = useState(20);
  const [termMonths, setTermMonths] = useState(24);
  const [planType, setPlanType] = useState<"internal" | "mortgage">("internal");

  // Support deep linking via ?floor=19&flat=159
  useEffect(() => {
    const qFloor = Number(searchParams.get("floor"));
    const qFlat = Number(searchParams.get("flat"));
    if (qFloor && qFloor >= 2 && qFloor <= project.floors) {
      setSelectedFloor(qFloor);
      if (qFlat) {
        const match = inventory.find(
          (u) => u.floor === qFloor && u.flatNumber === qFlat
        );
        if (match) {
          setSelectedUnit(match);
          setStage("unit");
          return;
        }
      }
      setStage("floor");
    }
  }, [searchParams, inventory, project.floors]);

  // Floor summary statistics
  const floorRows = useMemo(() => {
    const rows: {
      floor: number;
      available: number;
      total: number;
      minPriceUsd: number;
    }[] = [];
    for (let f = project.floors; f >= 2; f--) {
      const units = inventory.filter((u) => u.floor === f);
      const avail = units.filter((u) => u.status === "AVAILABLE");
      rows.push({
        floor: f,
        available: avail.length,
        total: units.length,
        minPriceUsd:
          avail.length > 0
            ? Math.min(...avail.map((u) => u.totalPriceUsd))
            : units[0]?.totalPriceUsd ?? 0,
      });
    }
    return rows;
  }, [inventory, project.floors]);

  const currentFloorUnits = useMemo(
    () =>
      selectedFloor !== null
        ? inventory.filter((u) => u.floor === selectedFloor)
        : [],
    [inventory, selectedFloor]
  );

  const hoveredFloorStats = hoveredFloor
    ? floorRows.find((r) => r.floor === hoveredFloor)
    : null;

  const formatMoney = (usd: number) =>
    currency === "GEL"
      ? `₾${Math.round(usd * USD_TO_GEL).toLocaleString()}`
      : `$${Math.round(usd).toLocaleString()}`;

  // Calculator math for selected unit
  const calc = useMemo(() => {
    if (!selectedUnit) return null;
    const total = selectedUnit.totalPriceUsd;
    const upfront = (total * downPaymentPct) / 100;
    const principal = total - upfront;
    let monthly = principal / termMonths;
    if (planType === "mortgage") {
      const r = 0.085 / 12;
      monthly = (principal * r) / (1 - Math.pow(1 + r, -termMonths));
    }
    return { upfront, monthly };
  }, [selectedUnit, downPaymentPct, termMonths, planType]);

  const handleSelectFloor = (floor: number) => {
    setSelectedFloor(floor);
    setSelectedUnit(null);
    setStage("floor");
  };

  const handleSelectUnit = (unit: ApartmentUnit) => {
    setSelectedUnit(unit);
    setUnitTab("our3d");
    setStage("unit");
  };

  return (
    <div className="min-h-screen pt-20 pb-16 bg-[#070B11]">
      {/* === TOP ARCHITECTURAL BREADCRUMB & STAGE BAR === */}
      <div className="border-b border-white/10 bg-[#0A1019]/90 backdrop-blur-xl sticky top-[62px] z-30">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-mono-tech">
            <Link
              href="/projects"
              className="inline-flex items-center gap-1.5 text-slate-400 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{tp.viewAll.split(" ")[0]}</span>
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-600" />

            <button
              type="button"
              onClick={() => {
                setStage("tower");
                setSelectedFloor(null);
                setSelectedUnit(null);
              }}
              className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                stage === "tower"
                  ? "bg-[#D9B682] text-[#080C12] font-bold"
                  : "text-slate-300 hover:text-white hover:bg-white/5"
              }`}
            >
              {t.stageTower}: {project.shortName[lang]}
            </button>

            {selectedFloor !== null && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
                <button
                  type="button"
                  onClick={() => {
                    setStage("floor");
                    setSelectedUnit(null);
                  }}
                  className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                    stage === "floor"
                      ? "bg-[#D9B682] text-[#080C12] font-bold"
                      : "text-slate-300 hover:text-white hover:bg-white/5"
                  }`}
                >
                  {t.stageFloor} ({t.floorLabel} {selectedFloor})
                </button>
              </>
            )}

            {selectedUnit && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
                <span className="px-2.5 py-1 rounded-lg bg-[#22C58B]/20 text-[#6ee7b7] border border-[#22C58B]/40 font-bold">
                  {t.stageUnit} (#{selectedUnit.flatNumber})
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Official Harvested Gallery Lightbox Button */}
            <button
              type="button"
              onClick={() => setGalleryOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/12 border border-white/12 text-xs text-slate-200 cursor-pointer"
            >
              <Images className="w-3.5 h-3.5 text-[#D9B682]" />
              <span>
                {t.officialGallery} ({project.gallery.length})
              </span>
            </button>

            {/* Quick Time-of-day toggle */}
            <button
              type="button"
              onClick={() => setTimeOfDay(timeOfDay > 0.6 ? 0.15 : timeOfDay > 0.35 ? 0.92 : 0.55)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/12 border border-white/12 text-xs text-slate-200 cursor-pointer"
              title="Cycle Lighting (Morning / Dusk / Night)"
            >
              {timeOfDay > 0.7 ? (
                <Moon className="w-3.5 h-3.5 text-[#7ec4ff]" />
              ) : (
                <Sun className="w-3.5 h-3.5 text-[#D9B682]" />
              )}
              <span className="hidden sm:inline font-mono-tech">
                {timeOfDay < 0.35 ? "DAY" : timeOfDay < 0.7 ? "DUSK" : "NIGHT"}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* === MAIN SPLIT VIEWPORT: 3D ARCHITECTURAL CANVAS + CONVERSION SIDEBAR === */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT 8 COLUMNS: INTERACTIVE 3D / HYBRID MEDIA VIEWPORT */}
          <div className="lg:col-span-8 space-y-4">
            <div className="relative rounded-3xl overflow-hidden border border-white/12 bg-[#070b12] h-[540px] sm:h-[640px]">
              {/* Stage 3 Media Tabs (Our 3D Cutaway vs Official 2D Render vs Official Sketchfab 3D) */}
              {stage === "unit" && selectedUnit && (
                <div className="absolute top-4 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
                  <div className="pointer-events-auto inline-flex p-1 rounded-xl glass-panel gap-1">
                    <button
                      type="button"
                      onClick={() => setUnitTab("our3d")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-mono-tech transition-colors cursor-pointer ${
                        unitTab === "our3d"
                          ? "bg-[#D9B682] text-[#080C12] font-bold"
                          : "text-slate-300 hover:text-white"
                      }`}
                    >
                      {t.tabOur3D}
                    </button>
                    {(selectedUnit.officialRenderUrl || project.heroImage) && (
                      <button
                        type="button"
                        onClick={() => setUnitTab("render")}
                        className={`px-3 py-1.5 rounded-lg text-xs font-mono-tech transition-colors cursor-pointer ${
                          unitTab === "render"
                            ? "bg-[#D9B682] text-[#080C12] font-bold"
                            : "text-slate-300 hover:text-white"
                        }`}
                      >
                        {t.tabOfficialRender}
                      </button>
                    )}
                    {selectedUnit.sketchfabEmbedUrl && (
                      <button
                        type="button"
                        onClick={() => setUnitTab("sketchfab")}
                        className={`px-3 py-1.5 rounded-lg text-xs font-mono-tech transition-colors cursor-pointer ${
                          unitTab === "sketchfab"
                            ? "bg-[#2A8CE6] text-white font-bold"
                            : "text-[#7ec4ff] hover:text-white"
                        }`}
                      >
                        {t.tabSketchfab}
                      </button>
                    )}
                  </div>

                  {/* Finish & Camera Controls when Our 3D Cutaway is active */}
                  {unitTab === "our3d" && (
                    <div className="pointer-events-auto inline-flex p-1 rounded-xl glass-panel gap-1">
                      {(["dollhouse", "interior"] as const).map((cam) => (
                        <button
                          key={cam}
                          type="button"
                          onClick={() => setApartmentCam(cam)}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-mono-tech cursor-pointer ${
                            apartmentCam === cam
                              ? "bg-white/15 text-white font-semibold"
                              : "text-slate-400 hover:text-white"
                          }`}
                        >
                          {cam === "dollhouse" ? t.cameraDollhouse : t.cameraInterior}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* VIEWPORT CONTENT (Keep WebGL Canvas mounted cleanly for instant 0ms tab switching) */}
              <div
                className={
                  stage === "unit" && (unitTab === "render" || unitTab === "sketchfab")
                    ? "w-full h-full opacity-0 pointer-events-none"
                    : "w-full h-full"
                }
              >
                <ProjectInspectorCanvas
                  project={project}
                  inventory={inventory}
                  stage={stage}
                  timeOfDay={timeOfDay}
                  xrayMode={xrayMode}
                  cameraPreset={cameraPreset}
                  hoveredFloor={hoveredFloor}
                  selectedFloor={selectedFloor}
                  selectedUnit={selectedUnit}
                  hoveredUnit={hoveredUnit}
                  finishMode={finishMode}
                  apartmentCameraMode={apartmentCam}
                  onHoverFloor={setHoveredFloor}
                  onSelectFloor={handleSelectFloor}
                  onHoverUnit={setHoveredUnit}
                  onSelectUnit={handleSelectUnit}
                />
              </div>

              {stage === "unit" && selectedUnit && unitTab === "render" && (
                <div className="absolute inset-0 z-10 w-full h-full flex flex-col items-center justify-center p-8 pt-20 bg-[#0a1019]">
                  <img
                    src={selectedUnit.officialRenderUrl ?? project.heroImage}
                    alt={`Flat #${selectedUnit.flatNumber} Official Render`}
                    className="max-h-full max-w-full object-contain rounded-2xl border border-white/15 shadow-2xl"
                  />
                  <div className="mt-3 text-xs font-mono-tech text-slate-400">
                    {selectedUnit.officialRenderUrl
                      ? `Official New Group Furnished Floor Render • Flat #${selectedUnit.flatNumber} (${selectedUnit.areaSqm} m²)`
                      : `Official Project Architectural Render • ${project.title[lang]}`}
                  </div>
                </div>
              )}

              {stage === "unit" && selectedUnit && unitTab === "sketchfab" && selectedUnit.sketchfabEmbedUrl && (
                <div className="absolute inset-0 z-10 w-full h-full flex flex-col bg-[#070b12]">
                  <div className="h-16 shrink-0 border-b border-white/10 bg-[#0A1019] flex items-center justify-end px-4">
                    <a
                      href={selectedUnit.sketchfabEmbedUrl.replace("/embed", "")}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] font-mono-tech text-[#7ec4ff] hover:text-white underline underline-offset-4"
                    >
                      Open Sketchfab Fullscreen ↗
                    </a>
                  </div>
                  <div className="relative flex-1 overflow-hidden">
                    <iframe
                      title={`New Group Flat #${selectedUnit.flatNumber} Sketchfab 3D`}
                      src={`${selectedUnit.sketchfabEmbedUrl}?autostart=1&ui_theme=dark&ui_infos=0`}
                      className="w-full h-full border-0 block"
                      allow="autoplay; fullscreen"
                      allowFullScreen
                    />
                  </div>
                </div>
              )}

              {/* STAGE 1 HUD OVERLAYS: X-Ray Toggle, Camera Presets & Hover Floor Telemetry */}
              {stage === "tower" && (
                <>
                  <div className="absolute top-4 left-4 right-4 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
                    <button
                      type="button"
                      onClick={() => setXrayMode((v) => !v)}
                      className={`pointer-events-auto inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-mono-tech border backdrop-blur-md transition-all cursor-pointer ${
                        xrayMode
                          ? "bg-[#22C58B]/20 text-[#6ee7b7] border-[#22C58B]/60 shadow-lg shadow-[#22C58B]/15"
                          : "glass-panel text-slate-300"
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{xrayMode ? t.xrayOn : t.xrayOff}</span>
                    </button>

                    <div className="pointer-events-auto inline-flex p-1 rounded-xl glass-panel gap-1">
                      {(["facade", "aerial", "courtyard"] as const).map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setCameraPreset(preset)}
                          className={`px-3 py-1 rounded-lg text-[11px] font-mono-tech uppercase cursor-pointer ${
                            cameraPreset === preset
                              ? "bg-[#D9B682] text-[#080C12] font-bold"
                              : "text-slate-300 hover:text-white"
                          }`}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Bottom Live Floor Hover Bar */}
                  <div className="pointer-events-none absolute bottom-4 left-4 right-4 z-10 flex items-end justify-between gap-4">
                    {hoveredFloorStats ? (
                      <div className="glass-panel-gold rounded-2xl px-4 py-3 flex items-center gap-5">
                        <div>
                          <div className="text-[10px] font-mono-tech uppercase text-[#D9B682]">
                            {t.floorLabel}
                          </div>
                          <div className="font-display text-2xl font-bold text-white">
                            {String(hoveredFloorStats.floor).padStart(2, "0")}
                          </div>
                        </div>
                        <div className="h-8 w-px bg-white/15" />
                        <div>
                          <div className="text-[10px] font-mono-tech uppercase text-slate-400">
                            {t.freeFlats}
                          </div>
                          <div
                            className={`font-mono-tech text-lg font-bold ${
                              hoveredFloorStats.available > 0
                                ? "text-[#22C58B]"
                                : "text-slate-400"
                            }`}
                          >
                            {hoveredFloorStats.available} / {hoveredFloorStats.total}
                          </div>
                        </div>
                        {hoveredFloorStats.available > 0 && (
                          <>
                            <div className="h-8 w-px bg-white/15 hidden sm:block" />
                            <div className="hidden sm:block">
                              <div className="text-[10px] font-mono-tech uppercase text-slate-400">
                                {tp.from}
                              </div>
                              <div className="font-mono-tech text-sm font-semibold text-white">
                                {formatMoney(hoveredFloorStats.minPriceUsd)}
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    ) : (
                      <div className="glass-panel rounded-xl px-3.5 py-2 text-xs text-slate-300 flex items-center gap-2">
                        <Box className="w-4 h-4 text-[#D9B682]" />
                        <span>{t.hoverFloorHint}</span>
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* STAGE 2 HUD OVERLAY: Floor Switcher Strip */}
              {stage === "floor" && selectedFloor !== null && (
                <div className="absolute bottom-4 left-4 right-4 z-10 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setStage("tower");
                      setSelectedFloor(null);
                    }}
                    className="glass-panel px-3.5 py-2 rounded-xl text-xs font-mono-tech text-white hover:border-[#D9B682]/50 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <ArrowLeft className="w-3.5 h-3.5 text-[#D9B682]" />
                    {t.backToTower}
                  </button>

                  <div className="glass-panel rounded-xl p-1.5 flex items-center gap-1 overflow-x-auto max-w-full">
                    {Array.from({ length: project.floors - 1 }, (_, i) => i + 2).map(
                      (f) => {
                        const row = floorRows.find((r) => r.floor === f);
                        const hasFree = (row?.available ?? 0) > 0;
                        return (
                          <button
                            key={f}
                            type="button"
                            onClick={() => handleSelectFloor(f)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-mono-tech transition-colors shrink-0 cursor-pointer ${
                              selectedFloor === f
                                ? "bg-[#D9B682] text-[#080C12] font-bold"
                                : hasFree
                                  ? "text-[#6ee7b7] hover:bg-white/10"
                                  : "text-slate-500 hover:bg-white/5"
                            }`}
                          >
                            {String(f).padStart(2, "0")}
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>
              )}

              {/* STAGE 3 BOTTOM OVERLAY: Finish Mode Switcher (White / Green / Furnished) */}
              {stage === "unit" && unitTab === "our3d" && (
                <div className="absolute bottom-4 left-4 right-4 z-10 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setStage("floor");
                      setSelectedUnit(null);
                    }}
                    className="glass-panel px-3.5 py-2 rounded-xl text-xs font-mono-tech text-white hover:border-[#D9B682]/50 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5 text-[#D9B682]" />
                    {t.backToFloor}
                  </button>

                  <div className="glass-panel-gold rounded-xl p-1 flex items-center gap-1">
                    {(
                      [
                        { id: "white", label: t.finishWhite },
                        { id: "green", label: t.finishGreen },
                        { id: "furnished", label: t.finishFurnished },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setFinishMode(opt.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-mono-tech transition-all cursor-pointer ${
                          finishMode === opt.id
                            ? "bg-[#D9B682] text-[#080C12] font-bold"
                            : "text-slate-300 hover:text-white"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Authentic Harvested Renders Strip below Canvas */}
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
              {project.gallery.slice(0, 4).map((imgUrl, idx) => (
                <button
                  key={imgUrl}
                  type="button"
                  onClick={() => {
                    setGalleryIdx(idx);
                    setGalleryOpen(true);
                  }}
                  className="group relative h-24 rounded-xl overflow-hidden border border-white/10 hover:border-[#D9B682]/60 transition-all cursor-pointer"
                >
                  <img
                    src={imgUrl}
                    alt={`${project.title[lang]} view ${idx + 1}`}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-black/25 group-hover:bg-black/0 transition-colors" />
                </button>
              ))}
            </div>
          </div>

          {/* RIGHT 4 COLUMNS: CONTEXTUAL ARCHITECTURAL TELEMETRY & CONVERSION PANEL */}
          <div className="lg:col-span-4 space-y-5">
            {/* === PER-PROJECT LANGGRAPH + LANGCHAIN AI BRIEF CARD === */}
            {aiBrief && (
              <div className="rounded-3xl p-5 bg-gradient-to-br from-[#0e1b29] via-[#0b1320] to-[#0b1818] border border-[#22C58B]/35 shadow-xl space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 text-[10px] font-mono-tech uppercase tracking-[0.18em] text-[#6ee7b7]">
                    <Cpu className="w-3.5 h-3.5 text-[#22C58B]" />
                    <span>LANGGRAPH AI BRIEF</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-[#22C58B]/15 border border-[#22C58B]/35 text-[10px] font-mono-tech font-bold text-[#6ee7b7]">
                    Score {aiBrief.investmentScore}/100
                  </span>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">
                  {aiBrief.architecturalSummary}
                </p>

                <div className="grid grid-cols-2 gap-2 text-[11px] font-mono-tech">
                  <div className="px-3 py-2 rounded-xl bg-white/[0.04] border border-white/8">
                    <div className="text-[9px] uppercase text-slate-400 flex items-center gap-1">
                      <TrendingUp className="w-3 h-3 text-[#D9B682]" />
                      Est. Yield
                    </div>
                    <div className="text-white font-semibold mt-0.5">
                      {aiBrief.rentalYieldPct}
                    </div>
                  </div>
                  <div className="px-3 py-2 rounded-xl bg-white/[0.04] border border-white/8">
                    <div className="text-[9px] uppercase text-slate-400">Pipeline</div>
                    <div className="text-[#7ec4ff] font-semibold mt-0.5 truncate">
                      {aiBrief.durationMs}ms • {aiBrief.graphTrace.length} nodes
                    </div>
                  </div>
                </div>

                {aiBrief.bestValueUnit && stage === "tower" && (
                  <button
                    type="button"
                    onClick={() => {
                      const pick = inventory.find(
                        (u) => u.id === aiBrief.bestValueUnit?.id
                      );
                      if (pick) {
                        setSelectedFloor(pick.floor);
                        handleSelectUnit(pick);
                      }
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#D9B682]/15 hover:bg-[#D9B682]/25 border border-[#D9B682]/40 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer"
                  >
                    <div className="text-[11px] font-mono-tech">
                      <div className="text-[#D9B682] font-bold">
                        AI Best Pick: F{aiBrief.bestValueUnit.floor} • Flat #
                        {aiBrief.bestValueUnit.flatNumber}
                      </div>
                      <div className="text-slate-300">
                        {aiBrief.bestValueUnit.areaSqm} m² •{" "}
                        {formatMoney(aiBrief.bestValueUnit.totalPriceUsd)}
                      </div>
                    </div>
                    <span className="text-[10px] font-mono-tech text-[#D9B682] shrink-0">
                      Jump 3D →
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() =>
                    openAi({
                      projectSlug: project.slug,
                      projectTitle: project.title[lang],
                      floor: selectedFloor ?? undefined,
                      flatNumber: selectedUnit?.flatNumber,
                    })
                  }
                  className="w-full py-2.5 px-4 rounded-xl bg-[#22C58B]/15 hover:bg-[#22C58B]/25 border border-[#22C58B]/40 text-[#6ee7b7] text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Bot className="w-4 h-4" />
                  <span>Ask LangGraph AI About {project.shortName[lang]}</span>
                </button>
              </div>
            )}

            {/* === PANEL FOR STAGE 1: TOWER OVERVIEW & FLOOR MATRIX === */}
            {stage === "tower" && (
              <div className="glass-panel rounded-3xl p-6 space-y-6">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-mono-tech uppercase border ${
                        project.status === "ACTIVE"
                          ? "bg-[#22C58B]/15 text-[#6ee7b7] border-[#22C58B]/40"
                          : "bg-white/10 text-slate-300 border-white/15"
                      }`}
                    >
                      {project.status} • {project.deliveryCondition.replace("_", " ")}
                    </span>
                    <span className="text-xs font-mono-tech text-[#D9B682]">
                      {project.endDate}
                    </span>
                  </div>

                  <h1 className="font-display text-2xl font-semibold text-white">
                    {project.title[lang]}
                  </h1>
                  <div className="flex items-center gap-1.5 text-xs text-slate-400">
                    <MapPin className="w-3.5 h-3.5 text-[#D9B682]" />
                    <span>{project.address[lang]}</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed pt-1">
                    {project.description[lang]}
                  </p>
                </div>

                {/* KPI Strip */}
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="p-3 rounded-xl bg-white/[0.04] border border-white/8 text-center">
                    <div className="font-mono-tech text-lg font-bold text-white">
                      {project.floors}
                    </div>
                    <div className="text-[10px] uppercase text-slate-400">
                      {tp.floors}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-white/[0.04] border border-white/8 text-center">
                    <div className="font-mono-tech text-lg font-bold text-white">
                      {project.flats}
                    </div>
                    <div className="text-[10px] uppercase text-slate-400">
                      {tp.flats}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-white/[0.04] border border-white/8 text-center">
                    <div className="font-mono-tech text-lg font-bold text-white">
                      {project.parkingSpaces}
                    </div>
                    <div className="text-[10px] uppercase text-slate-400">
                      {tp.parking}
                    </div>
                  </div>
                </div>

                {/* Sold Bar */}
                <div>
                  <div className="flex justify-between text-xs font-mono-tech mb-1.5">
                    <span className="text-slate-400">Allocation Progress</span>
                    <span className="text-[#D9B682] font-bold">
                      {project.soldPercentage}% {tp.sold}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#2A8CE6] to-[#D9B682]"
                      style={{ width: `${project.soldPercentage}%` }}
                    />
                  </div>
                </div>

                {/* Highlights */}
                <ul className="space-y-1.5">
                  {project.highlights[lang].map((h) => (
                    <li
                      key={h}
                      className="flex items-start gap-2 text-xs text-slate-300"
                    >
                      <Check className="w-3.5 h-3.5 text-[#22C58B] shrink-0 mt-0.5" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>

                {/* Interactive Floor Availability Matrix */}
                <div className="pt-3 border-t border-white/10 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-mono-tech">
                    <span className="text-[#D9B682] uppercase tracking-wider flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5" />
                      {t.selectFloor}
                    </span>
                    <span className="text-slate-400">2 — {project.floors}F</span>
                  </div>

                  <div data-lenis-prevent className="max-h-56 overflow-y-auto overscroll-contain space-y-1.5 pr-1">
                    {floorRows.map((row) => {
                      const hasFree = row.available > 0;
                      const isFeaturedFloor =
                        (project.slug === "universiteti" && row.floor === 19) ||
                        (project.slug === "paliashvili" && row.floor === 4);
                      return (
                        <button
                          key={row.floor}
                          type="button"
                          onMouseEnter={() => setHoveredFloor(row.floor)}
                          onMouseLeave={() => setHoveredFloor(null)}
                          onClick={() => handleSelectFloor(row.floor)}
                          className={`w-full px-3 py-2 rounded-xl flex items-center justify-between text-xs font-mono-tech border transition-all cursor-pointer ${
                            hoveredFloor === row.floor
                              ? "bg-[#D9B682]/15 border-[#D9B682] text-white"
                              : hasFree
                                ? "bg-white/[0.03] border-white/10 text-slate-200 hover:border-white/25"
                                : "bg-white/[0.015] border-white/5 text-slate-500"
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-bold">
                              F{String(row.floor).padStart(2, "0")}
                            </span>
                            {isFeaturedFloor && (
                              <span className="px-1.5 py-0.5 rounded bg-[#2A8CE6]/20 text-[#7ec4ff] text-[9px]">
                                SKETCHFAB 3D
                              </span>
                            )}
                          </div>
                          <span
                            className={
                              hasFree ? "text-[#22C58B] font-semibold" : "text-slate-500"
                            }
                          >
                            {hasFree ? `${row.available} free` : t.sold}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    openConcierge({
                      projectSlug: project.slug,
                      projectTitle: project.title[lang],
                    })
                  }
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#2A8CE6] to-[#1e6ec0] hover:brightness-110 text-white text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{TRANSLATIONS[lang].nav.concierge}</span>
                </button>
              </div>
            )}

            {/* === PANEL FOR STAGE 2: FLOOR UNITS LIST === */}
            {stage === "floor" && selectedFloor !== null && (
              <div className="glass-panel rounded-3xl p-6 space-y-5">
                <div>
                  <div className="text-[10px] font-mono-tech uppercase tracking-widest text-[#D9B682]">
                    {project.title[lang]}
                  </div>
                  <h2 className="font-display text-2xl font-semibold text-white mt-0.5">
                    {t.floorLabel} {String(selectedFloor).padStart(2, "0")}
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Select any apartment on the 3D floor plate or list below to inspect its 3D cutaway interior & payment calculator.
                  </p>
                </div>

                <div data-lenis-prevent className="space-y-2.5 max-h-[460px] overflow-y-auto overscroll-contain pr-1">
                  {currentFloorUnits.map((unit) => {
                    const isAvail = unit.status === "AVAILABLE";
                    const isRes = unit.status === "RESERVED";
                    return (
                      <button
                        key={unit.id}
                        type="button"
                        onMouseEnter={() => setHoveredUnit(unit)}
                        onMouseLeave={() => setHoveredUnit(null)}
                        onClick={() => handleSelectUnit(unit)}
                        className={`w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                          hoveredUnit?.id === unit.id
                            ? "bg-[#D9B682]/15 border-[#D9B682]"
                            : isAvail
                              ? "bg-white/[0.04] border-white/12 hover:border-[#22C58B]/60"
                              : "bg-white/[0.02] border-white/8 opacity-75 hover:opacity-100"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-display text-sm font-semibold text-white">
                              Flat #{unit.flatNumber}
                            </span>
                            {unit.sketchfabEmbedUrl && (
                              <span className="px-1.5 py-0.5 rounded bg-[#2A8CE6]/20 text-[#7ec4ff] text-[9px] font-mono-tech">
                                SKETCHFAB
                              </span>
                            )}
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-mono-tech uppercase ${
                              isAvail
                                ? "bg-[#22C58B]/20 text-[#6ee7b7]"
                                : isRes
                                  ? "bg-amber-500/20 text-amber-300"
                                  : "bg-slate-800 text-slate-400"
                            }`}
                          >
                            {isAvail ? t.available : isRes ? t.reserved : t.sold}
                          </span>
                        </div>

                        <div className="flex items-center justify-between mt-2 text-xs font-mono-tech">
                          <div className="flex items-center gap-3 text-slate-300">
                            <span>{unit.areaSqm} m²</span>
                            <span>{unit.rooms}R</span>
                            <span className="inline-flex items-center gap-1 text-slate-400">
                              <Compass className="w-3 h-3 text-[#D9B682]" />
                              {unit.orientation}
                            </span>
                          </div>
                          <span className="text-[#D9B682] font-bold">
                            {isAvail ? formatMoney(unit.totalPriceUsd) : "—"}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* === PANEL FOR STAGE 3: APARTMENT SPECS & PAYMENT CALCULATOR === */}
            {stage === "unit" && selectedUnit && (
              <div className="glass-panel-gold rounded-3xl p-6 space-y-5">
                {/* Unit Title & Status */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-[10px] font-mono-tech uppercase tracking-widest text-[#D9B682]">
                      {project.title[lang]} • {t.floorLabel} {selectedUnit.floor}
                    </div>
                    <h2 className="font-display text-2xl font-semibold text-white mt-0.5">
                      Flat #{selectedUnit.flatNumber}
                    </h2>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {selectedUnit.viewLabel[lang]} ({selectedUnit.orientation})
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-mono-tech uppercase font-bold ${
                      selectedUnit.status === "AVAILABLE"
                        ? "bg-[#22C58B]/20 text-[#6ee7b7] border border-[#22C58B]/40"
                        : selectedUnit.status === "RESERVED"
                          ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                          : "bg-slate-800 text-slate-400 border border-white/10"
                    }`}
                  >
                    {selectedUnit.status}
                  </span>
                </div>

                {/* Spec Grid */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
                    <div className="text-[10px] font-mono-tech uppercase text-slate-400">
                      {t.area}
                    </div>
                    <div className="font-mono-tech text-base font-bold text-white mt-0.5">
                      {selectedUnit.areaSqm} m²
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
                    <div className="text-[10px] font-mono-tech uppercase text-slate-400">
                      {t.rooms} / {t.balcony}
                    </div>
                    <div className="font-mono-tech text-base font-bold text-white mt-0.5">
                      {selectedUnit.rooms}R • {selectedUnit.balconySqm} m²
                    </div>
                  </div>
                </div>

                {/* Total Price Banner */}
                <div className="p-4 rounded-2xl bg-[#080C12]/80 border border-[#D9B682]/30 flex items-baseline justify-between">
                  <div>
                    <div className="text-[10px] font-mono-tech uppercase text-slate-400">
                      {formatMoney(selectedUnit.pricePerSqmUsd)} / m²
                    </div>
                    <div className="font-display text-2xl font-bold text-[#D9B682]">
                      {formatMoney(selectedUnit.totalPriceUsd)}
                    </div>
                  </div>
                  <div className="text-right text-[11px] font-mono-tech text-slate-400">
                    <div>Handover</div>
                    <div className="text-white">{project.endDate}</div>
                  </div>
                </div>

                {/* Live Payment & Installment Calculator */}
                {calc && (
                  <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4">
                    <div className="flex items-center gap-2 text-xs font-mono-tech uppercase tracking-wider text-white">
                      <Calculator className="w-4 h-4 text-[#D9B682]" />
                      <span>{t.calculatorTitle}</span>
                    </div>

                    {/* Plan Type Toggle */}
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPlanType("internal")}
                        className={`py-2 px-2 rounded-lg text-[11px] font-mono-tech transition-all cursor-pointer ${
                          planType === "internal"
                            ? "bg-[#D9B682] text-[#080C12] font-bold"
                            : "bg-white/[0.04] text-slate-300 border border-white/10"
                        }`}
                      >
                        {t.planInternal}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPlanType("mortgage")}
                        className={`py-2 px-2 rounded-lg text-[11px] font-mono-tech transition-all cursor-pointer ${
                          planType === "mortgage"
                            ? "bg-[#2A8CE6] text-white font-bold"
                            : "bg-white/[0.04] text-slate-300 border border-white/10"
                        }`}
                      >
                        {t.planMortgage}
                      </button>
                    </div>

                    {/* Down Payment Slider */}
                    <div>
                      <div className="flex justify-between text-xs font-mono-tech mb-1">
                        <span className="text-slate-400">{t.downPayment}</span>
                        <span className="text-[#D9B682] font-semibold">
                          {downPaymentPct}% ({formatMoney(calc.upfront)})
                        </span>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={50}
                        step={5}
                        value={downPaymentPct}
                        onChange={(e) => setDownPaymentPct(Number(e.target.value))}
                        className="w-full arch-slider"
                      />
                    </div>

                    {/* Term Slider */}
                    <div>
                      <div className="flex justify-between text-xs font-mono-tech mb-1">
                        <span className="text-slate-400">{t.termMonths}</span>
                        <span className="text-white font-semibold">
                          {termMonths} {t.months}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={12}
                        max={planType === "internal" ? 36 : 120}
                        step={6}
                        value={termMonths}
                        onChange={(e) => setTermMonths(Number(e.target.value))}
                        className="w-full arch-slider"
                      />
                    </div>

                    {/* Calculated Monthly Result */}
                    <div className="pt-3 border-t border-white/10 flex items-center justify-between">
                      <span className="text-xs text-slate-400">{t.monthlyPayment}</span>
                      <span className="font-display text-lg font-bold text-[#22C58B]">
                        {formatMoney(calc.monthly)}/mo
                      </span>
                    </div>
                  </div>
                )}

                {selectedUnit.status === "SOLD" && (
                  <p className="text-xs text-amber-300/90 bg-amber-500/10 border border-amber-500/25 rounded-xl p-3">
                    {t.soldOutMessage}
                  </p>
                )}

                {/* Context-Aware Reserve CTA -> Opens Concierge Pre-Filled */}
                <button
                  type="button"
                  onClick={() =>
                    openConcierge({
                      projectSlug: project.slug,
                      projectTitle: project.title[lang],
                      floor: selectedUnit.floor,
                      flatNumber: selectedUnit.flatNumber,
                      areaSqm: selectedUnit.areaSqm,
                      priceUsd: selectedUnit.totalPriceUsd,
                      planSummary: calc
                        ? `${planType === "internal" ? "0% Developer Installment" : "Bank Mortgage 8.5%"} • ${downPaymentPct}% down • ${termMonths}m (${formatMoney(calc.monthly)}/mo)`
                        : undefined,
                    })
                  }
                  className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-[#D9B682] to-[#c49c64] hover:brightness-110 text-[#080C12] font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#D9B682]/20 cursor-pointer"
                >
                  <Building2 className="w-4 h-4" />
                  <span>
                    {t.reserveCta} #{selectedUnit.flatNumber}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* === OFFICIAL ARCHITECTURAL RENDERS LIGHTBOX === */}
      {galleryOpen && (
        <div className="fixed inset-0 z-50 bg-black/92 backdrop-blur-xl flex flex-col items-center justify-center p-4 sm:p-8">
          <button
            type="button"
            onClick={() => setGalleryOpen(false)}
            className="absolute top-5 right-5 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            aria-label="Close Gallery"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="max-w-5xl w-full flex flex-col items-center gap-4">
            <img
              src={project.gallery[galleryIdx]}
              alt={`${project.title[lang]} render ${galleryIdx + 1}`}
              className="max-h-[72vh] w-auto object-contain rounded-2xl border border-white/15 shadow-2xl"
            />
            <div className="flex items-center gap-2 overflow-x-auto max-w-full py-1">
              {project.gallery.map((url, i) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setGalleryIdx(i)}
                  className={`w-20 h-14 rounded-lg overflow-hidden border-2 transition-all shrink-0 cursor-pointer ${
                    i === galleryIdx
                      ? "border-[#D9B682] scale-105"
                      : "border-transparent opacity-60 hover:opacity-100"
                  }`}
                >
                  <img src={url} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
