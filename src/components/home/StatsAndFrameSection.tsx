"use client";

import { useRef, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { Check, ArrowLeftRight, ShieldCheck, ArrowUpRight } from "lucide-react";
import { BRAND_ASSETS, COMPANY_INFO } from "@/data/projects";
import { TRANSLATIONS } from "@/data/translations";
import { useAppStore } from "@/store/useAppStore";
import { ParallaxCard3D, ParallaxWatermark } from "@/components/ui/ParallaxUI";

export function StatsAndFrameSection() {
  const { lang } = useAppStore();
  const ts = TRANSLATIONS[lang].stats;
  const tf = TRANSLATIONS[lang].frames;
  const [split, setSplit] = useState(52);

  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });
  const imageY = useTransform(scrollYProgress, [0, 1], [48, -48]);

  return (
    <section
      id="frame-lab"
      ref={sectionRef}
      className="relative py-24 arch-grid-bg border-t border-white/8 overflow-hidden"
    >
      <ParallaxWatermark text="PRECISION ARCHITECTURE" direction={1} />
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-24">
        {/* === WHO WE ARE + ARCHITECTURAL KPI GRID === */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 text-xs font-mono-tech uppercase tracking-[0.25em] text-[#D9B682]">
              <span className="w-8 h-px bg-[#D9B682]" />
              {ts.sectionEyebrow}
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white leading-tight">
              {ts.sectionTitle}
            </h2>
            <p className="text-slate-300 text-base leading-relaxed max-w-2xl">
              {ts.sectionBody}
            </p>

            {/* 4 Architectural Counter Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 pt-2">
              {COMPANY_INFO.stats.map((st, idx) => (
                <motion.div
                  key={st.key}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.4 }}
                  transition={{ duration: 0.45, delay: idx * 0.08 }}
                  className="glass-panel rounded-2xl p-4 border-white/10"
                >
                  <div className="font-display text-2xl sm:text-3xl font-bold text-[#D9B682]">
                    {st.value}
                    {st.suffix}
                  </div>
                  <div className="text-xs text-slate-400 mt-1.5 leading-snug">
                    {ts[st.key]}
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Strategic Partner Strip (cleanly preserving GT Development partnership) */}
            <div className="pt-2">
              <a
                href={BRAND_ASSETS.gtDevelopmentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-4 px-5 py-3 rounded-2xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/10 transition-colors"
              >
                <span className="text-[10px] font-mono-tech uppercase tracking-[0.22em] text-slate-400">
                  {ts.sponsoredBy}
                </span>
                <span className="h-4 w-px bg-white/15" />
                <img
                  src={BRAND_ASSETS.gtDevelopmentLogo}
                  alt="GT Development"
                  className="h-6 object-contain brightness-110"
                />
                <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
              </a>
            </div>
          </div>

          {/* Right: Authentic Harvested Architectural Showcase Card with Vertical Parallax + 3D Tilt */}
          <motion.div style={{ y: imageY }} className="lg:col-span-5 will-change-transform">
            <ParallaxCard3D className="rounded-3xl">
            <div className="relative rounded-3xl overflow-hidden glass-panel-gold p-3">
              <div className="relative rounded-2xl overflow-hidden aspect-[4/4.5] bg-[#0d1522]">
                <img
                  src={BRAND_ASSETS.homeFeatured}
                  alt="New Group University Flagship Render"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#080C12] via-transparent to-transparent" />
                <div className="absolute bottom-4 inset-x-4 flex items-center justify-between glass-panel rounded-xl px-4 py-3">
                  <div>
                    <div className="text-[10px] font-mono-tech uppercase tracking-widest text-[#D9B682]">
                      LLC NEW GROUP • ID {COMPANY_INFO.identificationNumber}
                    </div>
                    <div className="text-sm font-semibold text-white mt-0.5">
                      New Group University • 29.09.2026
                    </div>
                  </div>
                  <ShieldCheck className="w-5 h-5 text-[#22C58B] shrink-0" />
                </div>
              </div>
            </div>
            </ParallaxCard3D>
          </motion.div>
        </div>

        {/* === INTERACTIVE WHITE FRAME VS GREEN FRAME SPLIT COMPARATOR === */}
        <div className="space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-mono-tech uppercase tracking-[0.25em] text-[#2A8CE6]">
                <span className="w-8 h-px bg-[#2A8CE6]" />
                {tf.eyebrow}
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white mt-2">
                {tf.title}
              </h2>
              <p className="text-sm text-slate-400 mt-1.5 max-w-xl">
                {tf.subtitle}
              </p>
            </div>
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/[0.04] border border-white/10 text-xs font-mono-tech text-slate-300">
              <ArrowLeftRight className="w-3.5 h-3.5 text-[#D9B682]" />
              <span>
                {tf.whiteTitle} ({split}%) / {tf.greenTitle} ({100 - split}%)
              </span>
            </div>
          </div>

          {/* Visual Split Architectural Blueprint Box */}
          <div className="relative rounded-3xl overflow-hidden border border-white/12 bg-[#0b111c]">
            <div className="relative h-[280px] sm:h-[320px] select-none overflow-hidden">
              {/* Green Frame Layer (Full Right Background) */}
              <div className="absolute inset-0 bg-gradient-to-br from-[#0c2621] via-[#0e1b24] to-[#0a121d] p-6 sm:p-10 flex flex-col justify-between">
                <div className="ml-auto text-right">
                  <span className="px-3 py-1 rounded-full bg-[#22C58B]/20 border border-[#22C58B]/50 text-[#6ee7b7] text-[10px] font-mono-tech uppercase tracking-widest">
                    {tf.greenTag}
                  </span>
                  <div className="font-display text-2xl sm:text-3xl font-semibold text-white mt-2">
                    {tf.greenTitle}
                  </div>
                </div>
                {/* Stylized radiant floor heating schematic SVG */}
                <svg
                  className="absolute inset-0 w-full h-full opacity-25 pointer-events-none"
                  viewBox="0 0 800 320"
                  preserveAspectRatio="none"
                >
                  <path
                    d="M420 60 H740 V95 H450 V130 H740 V165 H450 V200 H740 V235 H450 V270 H740"
                    fill="none"
                    stroke="#22C58B"
                    strokeWidth="3"
                    strokeDasharray="8 6"
                  />
                  <circle cx="420" cy="60" r="6" fill="#22C58B" />
                  <circle cx="740" cy="270" r="6" fill="#38bdf8" />
                </svg>
                <div className="ml-auto text-right max-w-xs text-xs font-mono-tech text-[#6ee7b7]/90">
                  MEP + RADIANT HEATING + TILED BALCONY + ACOUSTIC INSULATION
                </div>
              </div>

              {/* White Frame Layer (Clipped Left Foreground) */}
              <div
                className="absolute inset-0 bg-gradient-to-br from-[#1b2433] via-[#141c28] to-[#0f1622] p-6 sm:p-10 flex flex-col justify-between"
                style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
              >
                <div>
                  <span className="px-3 py-1 rounded-full bg-white/10 border border-white/25 text-slate-200 text-[10px] font-mono-tech uppercase tracking-widest">
                    {tf.whiteTag}
                  </span>
                  <div className="font-display text-2xl sm:text-3xl font-semibold text-white mt-2">
                    {tf.whiteTitle}
                  </div>
                </div>
                {/* Structural blueprint grid schematic */}
                <svg
                  className="absolute inset-0 w-full h-full opacity-20 pointer-events-none"
                  viewBox="0 0 800 320"
                  preserveAspectRatio="none"
                >
                  <rect
                    x="40"
                    y="45"
                    width="340"
                    height="230"
                    fill="none"
                    stroke="#D9B682"
                    strokeWidth="2"
                  />
                  <line x1="210" y1="45" x2="210" y2="275" stroke="#D9B682" strokeWidth="1.5" />
                  <line x1="40" y1="160" x2="380" y2="160" stroke="#D9B682" strokeWidth="1.5" />
                </svg>
                <div className="max-w-xs text-xs font-mono-tech text-[#D9B682]/90">
                  MONOLITHIC FRAME + PLASTERED WALLS + SCREED + DOUBLE GLAZING
                </div>
              </div>

              {/* Vertical Divider Handle */}
              <div
                className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-[#D9B682] shadow-[0_0_20px_#D9B682]"
                style={{ left: `${split}%` }}
              >
                <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-10 h-10 rounded-full bg-[#D9B682] text-[#080C12] flex items-center justify-center shadow-xl">
                  <ArrowLeftRight className="w-4 h-4" />
                </div>
              </div>

              {/* Invisible accessible range overlay */}
              <input
                type="range"
                min={12}
                max={88}
                value={split}
                onChange={(e) => setSplit(Number(e.target.value))}
                aria-label="Compare White Frame and Green Frame"
                className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-20"
              />
            </div>

            {/* Side-by-Side Spec Checklists */}
            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-white/10 bg-[#0A1019]">
              <div className="p-6 sm:p-7 space-y-3">
                <div className="font-display text-sm font-semibold text-white flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                  {tf.whiteTitle}
                </div>
                <ul className="space-y-2.5">
                  {tf.whiteItems.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-sm text-slate-300"
                    >
                      <Check className="w-4 h-4 text-[#D9B682] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="p-6 sm:p-7 space-y-3">
                <div className="font-display text-sm font-semibold text-white flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#22C58B]" />
                  {tf.greenTitle}
                </div>
                <ul className="space-y-2.5">
                  {tf.greenItems.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-sm text-slate-300"
                    >
                      <Check className="w-4 h-4 text-[#22C58B] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
