"use client";

import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import {
  ArrowUpRight,
  Search,
  Sun,
  Sunset,
  Moon,
  Box,
  Move3d,
  Home,
  Compass,
} from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { PROJECTS } from "@/data/projects";
import { TRANSLATIONS } from "@/data/translations";
import { useIsMobileOrTouch } from "@/hooks/useMobileAndVisibility";

const HeroCanvas = dynamic(
  () => import("@/components/three/HeroCanvas").then((m) => m.HeroCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full bg-[#080C12] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-slate-400">
          <div className="w-10 h-10 rounded-full border-2 border-[#D9B682]/30 border-t-[#D9B682] animate-spin" />
          <span className="text-xs font-mono-tech uppercase tracking-[0.25em]">
            Initializing 3D Architecture
          </span>
        </div>
      </div>
    ),
  }
);

const HERO_SHOWCASE_SLUGS = [
  "universiteti",
  "paliashvili",
  "nucubidze4",
  "vazisubani",
] as const;

export function HeroSection() {
  const { lang, timeOfDay, setTimeOfDay, openFinder } = useAppStore();
  const t = TRANSLATIONS[lang].hero;

  const isMobile = useIsMobileOrTouch();
  const [heroSlug, setHeroSlug] = useState<string>("universiteti");
  const activeHeroProject =
    PROJECTS.find((p) => p.slug === heroSlug) ?? PROJECTS[0];

  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });
  const textY = useTransform(scrollYProgress, [0, 1], [0, -90]);
  const textOpacity = useTransform(scrollYProgress, [0, 0.72], [1, 0.12]);
  const hudY = useTransform(scrollYProgress, [0, 1], [0, 36]);

  return (
    <section
      id="hero-3d"
      ref={sectionRef}
      className="relative min-h-[100svh] w-full overflow-x-clip flex flex-col justify-between pt-20 sm:pt-24 pb-6 sm:pb-8"
    >
      {/* Live Full-Bleed Three.js Canvas with Switchable Bespoke 3D Towers */}
      <div
        className={`absolute inset-0 z-0 ${
          isMobile ? "pointer-events-none touch-pan-y" : ""
        }`}
      >
        <HeroCanvas projectSlug={heroSlug} />
      </div>

      {/* Atmospheric left editorial vignette + mobile legibility scrim */}
      <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-b lg:bg-gradient-to-r from-[#080C12]/80 via-[#080C12]/42 to-[#080C12]/82 lg:from-[#080C12]/90 lg:via-[#080C12]/48 lg:to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 z-10 bg-gradient-to-t from-[#080C12] via-[#080C12]/60 to-transparent" />

      {/* Top-Right Architectural Coordinates Telemetry Badge */}
      <div className="hidden xl:flex pointer-events-none absolute top-24 right-8 z-20 glass-panel rounded-xl px-3.5 py-2 items-center gap-3 text-[10px] font-mono-tech text-slate-300 tracking-widest">
        <Compass className="w-3.5 h-3.5 text-[#D9B682]" />
        <span>41°43&apos;N 44°43&apos;E • TBILISI</span>
        <span className="text-white/20">|</span>
        <span className="text-[#22C58B]">LIVE 3D WEBGL</span>
      </div>

      {/* Main Hero Editorial Overlay (static native scroll on mobile; parallax on desktop) */}
      <motion.div
        style={isMobile ? undefined : { y: textY, opacity: textOpacity }}
        className="relative z-20 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 my-auto py-5 sm:py-8 pointer-events-none lg:will-change-transform"
      >
        <div className="max-w-2xl pointer-events-auto">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.06] border border-[#D9B682]/35 backdrop-blur-md mb-6"
          >
            <span className="w-2 h-2 rounded-full bg-[#D9B682]" />
            <span className="text-[11px] font-mono-tech tracking-[0.2em] uppercase text-[#D9B682]">
              {t.eyebrow}
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.08 }}
            className="font-display text-4xl sm:text-5xl lg:text-[62px] font-semibold leading-[1.06] tracking-tight text-white"
          >
            {t.titleLine1}
            <br />
            <span className="bg-gradient-to-r from-[#F4F6F9] via-[#D9B682] to-[#2A8CE6] bg-clip-text text-transparent">
              {t.titleLine2}
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.16 }}
            className="mt-5 text-base sm:text-lg text-slate-300 max-w-xl leading-relaxed"
          >
            {t.subtitle}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.24 }}
            className="mt-8 flex flex-wrap items-center gap-3"
          >
            <Link
              href={`/projects/${activeHeroProject.slug}`}
              className="group inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full bg-[#D9B682] hover:bg-[#e5c798] text-[#080C12] font-semibold text-sm tracking-wide shadow-xl shadow-[#D9B682]/25 transition-all"
            >
              <Box className="w-4 h-4" />
              <span>{t.ctaExplore}</span>
              <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </Link>

            <a
              href="#residences-3d"
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full bg-[#2A8CE6]/20 hover:bg-[#2A8CE6]/30 border border-[#2A8CE6]/50 text-[#a5d4ff] font-medium text-sm transition-all"
            >
              <Home className="w-4 h-4" />
              <span>
                {lang === "en" ? "3D Single Apartments" : "3D ბინები"}
              </span>
            </a>

            <button
              type="button"
              onClick={openFinder}
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full glass-panel hover:border-[#D9B682]/50 text-white font-medium text-sm transition-all cursor-pointer"
            >
              <Search className="w-4 h-4 text-[#D9B682]" />
              <span>{t.ctaFinder}</span>
            </button>
          </motion.div>

          {/* Subtle interactive 3D hint (desktop orbit vs mobile native scroll) */}
          <div className="mt-5 sm:mt-6 inline-flex items-center gap-2 text-[11px] font-mono-tech text-slate-400">
            <Move3d className="w-3.5 h-3.5 text-[#2A8CE6]" />
            <span>
              {isMobile
                ? lang === "en"
                  ? "Live 3D Architecture • Swipe up to explore"
                  : "ცოცხალი 3D არქიტექტურა • ჩამოსქროლეთ"
                : t.hintDrag}
            </span>
          </div>
        </div>
      </motion.div>

      {/* Bottom HUD Bar: Live 3D Tower Switcher + Time-of-Day Scrubber + Active Tower Card */}
      <motion.div
        style={isMobile ? undefined : { y: hudY }}
        className="relative z-20 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row items-stretch lg:items-end justify-between gap-3 sm:gap-4 pointer-events-none lg:will-change-transform"
      >
        <div className="pointer-events-auto flex flex-col gap-2.5 w-full lg:w-[560px]">
          {/* Live Bespoke 3D Tower Switcher */}
          <div className="glass-panel rounded-2xl p-1.5 flex items-center gap-1 flex-wrap sm:flex-nowrap">
            {HERO_SHOWCASE_SLUGS.map((slug) => {
              const p = PROJECTS.find((item) => item.slug === slug)!;
              const active = heroSlug === slug;
              return (
                <button
                  key={slug}
                  type="button"
                  onClick={() => setHeroSlug(slug)}
                  className={`flex-1 px-2.5 py-1.5 rounded-xl text-[11px] font-mono-tech whitespace-nowrap transition-all cursor-pointer ${
                    active
                      ? "bg-[#D9B682] text-[#080C12] font-bold shadow-sm"
                      : "text-slate-300 hover:text-white hover:bg-white/[0.06]"
                  }`}
                >
                  {p.shortName[lang].split(" ")[0]} • {p.floors}F
                </button>
              );
            })}
          </div>

          {/* Time-of-Day Interactive WebGL Lighting Dial */}
          <div className="glass-panel rounded-2xl px-4 py-3">
            <div className="flex items-center justify-between text-[10px] font-mono-tech uppercase tracking-widest text-slate-400 mb-2.5">
              <button
                type="button"
                onClick={() => setTimeOfDay(0.1)}
                className={`inline-flex items-center gap-1 transition-colors cursor-pointer ${
                  timeOfDay < 0.35 ? "text-[#D9B682] font-bold" : "hover:text-white"
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                {t.timeMorning}
              </button>
              <button
                type="button"
                onClick={() => setTimeOfDay(0.55)}
                className={`inline-flex items-center gap-1 transition-colors cursor-pointer ${
                  timeOfDay >= 0.35 && timeOfDay <= 0.75
                    ? "text-[#D9B682] font-bold"
                    : "hover:text-white"
                }`}
              >
                <Sunset className="w-3.5 h-3.5" />
                {t.timeGolden}
              </button>
              <button
                type="button"
                onClick={() => setTimeOfDay(0.95)}
                className={`inline-flex items-center gap-1 transition-colors cursor-pointer ${
                  timeOfDay > 0.75 ? "text-[#7ec4ff] font-bold" : "hover:text-white"
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                {t.timeNight}
              </button>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={timeOfDay}
              onChange={(e) => setTimeOfDay(Number(e.target.value))}
              aria-label="Atmosphere Time of Day"
              className="w-full arch-slider"
            />
          </div>
        </div>

        {/* Active Hero Tower Live Telemetry Card */}
        <Link
          href={`/projects/${activeHeroProject.slug}`}
          className="pointer-events-auto group glass-panel-gold rounded-2xl p-3.5 flex items-center gap-4 hover:scale-[1.015] transition-all max-w-md"
        >
          <img
            src={activeHeroProject.heroImage}
            alt={activeHeroProject.title[lang]}
            className="w-16 h-16 rounded-xl object-cover shrink-0 border border-white/15"
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 text-[10px] font-mono-tech uppercase tracking-wider text-[#22C58B]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#22C58B] animate-pulse" />
              {t.liveFlagship}
            </div>
            <div className="font-display text-sm font-semibold text-white truncate mt-0.5">
              {activeHeroProject.title[lang]}
            </div>
            <div className="flex items-center gap-3 mt-1 text-[11px] font-mono-tech text-slate-300">
              <span>
                {activeHeroProject.floors} {t.floorsLabel}
              </span>
              <span className="text-white/25">•</span>
              <span className="text-[#D9B682]">
                {activeHeroProject.soldPercentage}% {t.soldLabel}
              </span>
              <span className="text-white/25">•</span>
              <span>{activeHeroProject.endDate}</span>
            </div>
          </div>
          <div className="w-9 h-9 rounded-full bg-[#D9B682]/15 group-hover:bg-[#D9B682] text-[#D9B682] group-hover:text-[#080C12] flex items-center justify-center transition-colors shrink-0">
            <ArrowUpRight className="w-4 h-4" />
          </div>
        </Link>
      </motion.div>
    </section>
  );
}
