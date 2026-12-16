"use client";

import Link from "next/link";
import { ArrowUpRight, ShieldCheck, Building2, CheckCircle2 } from "lucide-react";
import { BRAND_ASSETS, COMPANY_INFO, PROJECTS } from "@/data/projects";
import { TRANSLATIONS } from "@/data/translations";
import { useAppStore } from "@/store/useAppStore";

export default function AboutPage() {
  const { lang, openConcierge } = useAppStore();
  const ta = TRANSLATIONS[lang].about;
  const ts = TRANSLATIONS[lang].stats;

  const milestones = [
    { year: "2015–2016", label: "Nutsubidze Plateau & Golden Ark (Tsabadze #8b)" },
    { year: "2017–2018", label: "Gelovani Ave, Digmis Masivi & Qavtaradze #58" },
    { year: "2020", label: "Qavtaradze 60 Landmark & Corporate Headquarters" },
    { year: "2024", label: "Gogoli Street, Dighomi Residence & Aleksidze #2" },
    { year: "2025–2028", label: "University 20F Flagship, Paliashvili Boutique, Nutsubidze IV, Vazisubani & Dighomi 2027" },
  ];

  return (
    <div className="min-h-screen pt-28 pb-24 arch-grid-bg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20">
        {/* Hero */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 text-xs font-mono-tech uppercase tracking-[0.25em] text-[#D9B682]">
              <span className="w-8 h-px bg-[#D9B682]" />
              {ta.eyebrow}
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-semibold text-white leading-tight">
              {ta.title}
            </h1>
            <p className="text-base text-slate-300 leading-relaxed max-w-2xl">
              {ta.lead}
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              {COMPANY_INFO.stats.map((st) => (
                <div key={st.key} className="glass-panel rounded-2xl p-4">
                  <div className="font-display text-2xl sm:text-3xl font-bold text-[#D9B682]">
                    {st.value}
                    {st.suffix}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">{ts[st.key]}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="glass-panel-gold rounded-3xl p-3">
              <div className="relative rounded-2xl overflow-hidden aspect-[4/4.2]">
                <img
                  src={PROJECTS[1].heroImage}
                  alt="New Group Paliashvili Boutique"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#080C12] via-transparent to-transparent" />
                <div className="absolute bottom-4 inset-x-4 glass-panel rounded-xl px-4 py-3 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-mono-tech text-[#D9B682] uppercase">
                      {COMPANY_INFO.legalName}
                    </div>
                    <div className="text-xs text-slate-200 font-mono-tech">
                      ID {COMPANY_INFO.identificationNumber} • TBILISI
                    </div>
                  </div>
                  <ShieldCheck className="w-5 h-5 text-[#22C58B]" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Three Pillars */}
        <div className="space-y-8">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white">
            {ta.valuesTitle}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {ta.values.map((val) => (
              <div
                key={val.num}
                className="glass-panel rounded-3xl p-7 space-y-4 hover:border-[#D9B682]/40 transition-colors"
              >
                <div className="font-mono-tech text-3xl font-bold text-[#D9B682]/80">
                  {val.num}
                </div>
                <h3 className="font-display text-lg font-semibold text-white leading-snug">
                  {val.title}
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">{val.body}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Architectural Delivery Timeline */}
        <div className="glass-panel rounded-3xl p-7 sm:p-10 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-mono-tech uppercase tracking-[0.22em] text-[#2A8CE6]">
                10+ YEAR TRACK RECORD
              </div>
              <h2 className="font-display text-2xl font-semibold text-white mt-1">
                16 Developments Across Tbilisi
              </h2>
            </div>
            <Link
              href="/projects"
              className="inline-flex items-center gap-1.5 text-xs font-mono-tech text-[#D9B682] hover:underline"
            >
              Inspect All Projects in 3D <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 pt-2">
            {milestones.map((m) => (
              <div
                key={m.year}
                className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2"
              >
                <div className="inline-flex items-center gap-1.5 font-mono-tech text-xs font-bold text-[#D9B682]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#22C58B]" />
                  {m.year}
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{m.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Partner & Direct CTA */}
        <div className="glass-panel-gold rounded-3xl p-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <img
              src={BRAND_ASSETS.gtDevelopmentLogo}
              alt="GT Development"
              className="h-9 object-contain"
            />
            <div className="h-8 w-px bg-white/15" />
            <div>
              <div className="text-[10px] font-mono-tech uppercase tracking-widest text-[#D9B682]">
                {ts.sponsoredBy}
              </div>
              <div className="text-sm text-slate-200">
                Strategic architectural & engineering collaboration in Georgia
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openConcierge(null)}
            className="px-6 py-3.5 rounded-full bg-[#D9B682] hover:bg-[#e5c798] text-[#080C12] font-semibold text-xs uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
          >
            <Building2 className="w-4 h-4" />
            <span>{TRANSLATIONS[lang].nav.concierge}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
