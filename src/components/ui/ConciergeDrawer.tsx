"use client";

import { useState, useEffect } from "react";
import { X, Sparkles, Phone, MessageCircle, CheckCircle2, Building2 } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { COMPANY_INFO, USD_TO_GEL } from "@/data/projects";
import { TRANSLATIONS } from "@/data/translations";

export function ConciergeDrawer() {
  const {
    lang,
    currency,
    conciergeOpen,
    conciergeContext,
    openConcierge,
    closeConcierge,
  } = useAppStore();
  const t = TRANSLATIONS[lang].concierge;

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!conciergeOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeConcierge();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [conciergeOpen, closeConcierge]);

  useEffect(() => {
    if (conciergeOpen) {
      setSubmitted(false);
      if (conciergeContext?.flatNumber) {
        setMessage(
          `Interested in ${conciergeContext.projectTitle ?? "New Group"} — Floor ${conciergeContext.floor}, Flat #${conciergeContext.flatNumber} (${conciergeContext.areaSqm} m²). ${
            conciergeContext.planSummary ? `Preferred plan: ${conciergeContext.planSummary}.` : ""
          }`
        );
      } else if (conciergeContext?.projectTitle) {
        setMessage(
          `Requesting brochure, floor availability & payment terms for ${conciergeContext.projectTitle}.`
        );
      } else {
        setMessage("");
      }
    }
  }, [conciergeOpen, conciergeContext]);

  const formatMoney = (usd?: number) => {
    if (!usd) return "";
    if (currency === "GEL") return `₾${Math.round(usd * USD_TO_GEL).toLocaleString()}`;
    return `$${Math.round(usd).toLocaleString()}`;
  };

  const whatsappText = encodeURIComponent(
    conciergeContext?.flatNumber
      ? `Hello New Group! I'm interested in ${conciergeContext.projectTitle}, Floor ${conciergeContext.floor}, Flat #${conciergeContext.flatNumber} (${conciergeContext.areaSqm} m²).`
      : "Hello New Group! I'd like to schedule a consultation."
  );

  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || submitting) return;
    setSubmitting(true);
    try {
      await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "concierge",
          name,
          phone,
          email,
          message,
          projectSlug: conciergeContext?.projectSlug ?? null,
          projectTitle: conciergeContext?.projectTitle ?? null,
          floor: conciergeContext?.floor ?? null,
          flatNumber: conciergeContext?.flatNumber ?? null,
          areaSqm: conciergeContext?.areaSqm ?? null,
          priceUsd: conciergeContext?.priceUsd ?? null,
          planSummary: conciergeContext?.planSummary ?? null,
        }),
      });
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* Mobile-only Floating Concierge Trigger (Desktop always has Navbar Concierge CTA, avoiding any HUD overlap) */}
      {!conciergeOpen && (
        <button
          type="button"
          onClick={() => openConcierge(null)}
          className="sm:hidden fixed bottom-5 right-5 z-40 group flex items-center gap-2 pl-3 pr-3.5 py-2.5 rounded-full glass-panel-gold text-white hover:scale-105 transition-all cursor-pointer"
          aria-label={t.title}
        >
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#22C58B] opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#22C58B]" />
          </span>
          <Sparkles className="w-4 h-4 text-[#D9B682]" />
        </button>
      )}

      {/* Slide-over Backdrop & Drawer */}
      {conciergeOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={closeConcierge}
          />
          <aside
            data-lenis-prevent
            className="relative w-full max-w-md bg-[#0B111B] border-l border-white/12 h-full overflow-y-auto overscroll-contain p-6 sm:p-7 flex flex-col justify-between shadow-2xl"
          >
            <div>
              {/* Header */}
              <div className="flex items-start justify-between gap-4 pb-5 border-b border-white/10">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-[10px] font-mono-tech uppercase tracking-[0.2em] text-[#D9B682]">
                    <Sparkles className="w-3.5 h-3.5" />
                    NEW GROUP CONCIERGE
                  </div>
                  <h2 className="font-display text-lg font-semibold text-white mt-1">
                    {t.title}
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">{t.subtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={closeConcierge}
                  className="p-2 rounded-full bg-white/[0.06] hover:bg-white/15 text-slate-300 transition-colors cursor-pointer"
                  aria-label="Close Concierge"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Pre-filled Unit Context Banner */}
              {conciergeContext?.projectTitle && (
                <div className="mt-5 p-4 rounded-xl bg-[#D9B682]/10 border border-[#D9B682]/35 space-y-1.5">
                  <div className="flex items-center gap-2 text-[10px] font-mono-tech uppercase tracking-wider text-[#D9B682]">
                    <Building2 className="w-3.5 h-3.5" />
                    {t.selectedUnitBanner}
                  </div>
                  <div className="text-sm font-semibold text-white">
                    {conciergeContext.projectTitle}
                    {conciergeContext.flatNumber ? ` • Flat #${conciergeContext.flatNumber}` : ""}
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs font-mono-tech text-slate-300">
                    {conciergeContext.floor && <span>Floor {conciergeContext.floor}</span>}
                    {conciergeContext.areaSqm && <span>{conciergeContext.areaSqm} m²</span>}
                    {conciergeContext.priceUsd && (
                      <span className="text-[#D9B682] font-semibold">
                        {formatMoney(conciergeContext.priceUsd)}
                      </span>
                    )}
                  </div>
                  {conciergeContext.planSummary && (
                    <div className="text-[11px] text-slate-400 pt-1 border-t border-white/10">
                      {conciergeContext.planSummary}
                    </div>
                  )}
                </div>
              )}

              {/* Form or Success Confirmation */}
              {submitted ? (
                <div className="mt-8 p-6 rounded-2xl bg-[#22C58B]/10 border border-[#22C58B]/35 text-center space-y-3">
                  <CheckCircle2 className="w-10 h-10 text-[#22C58B] mx-auto" />
                  <h3 className="font-display text-lg text-white">{t.successTitle}</h3>
                  <p className="text-sm text-slate-300 leading-relaxed">{t.successBody}</p>
                  <button
                    type="button"
                    onClick={closeConcierge}
                    className="mt-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                  <div>
                    <label className="block text-xs font-mono-tech uppercase tracking-wider text-slate-400 mb-1.5">
                      {t.name} *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Giorgi Beridze"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.05] border border-white/12 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#D9B682]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-mono-tech uppercase tracking-wider text-slate-400 mb-1.5">
                        {t.phone} *
                      </label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+995 5XX XXX XXX"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.05] border border-white/12 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#D9B682]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono-tech uppercase tracking-wider text-slate-400 mb-1.5">
                        {t.email}
                      </label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@domain.com"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.05] border border-white/12 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#D9B682]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-mono-tech uppercase tracking-wider text-slate-400 mb-1.5">
                      {t.message}
                    </label>
                    <textarea
                      rows={3}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.05] border border-white/12 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#D9B682] resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#D9B682] to-[#c49c64] hover:brightness-110 text-[#080C12] font-semibold text-sm tracking-wide transition-all shadow-lg shadow-[#D9B682]/20 cursor-pointer"
                  >
                    {t.submit}
                  </button>
                </form>
              )}
            </div>

            {/* Direct Instant Channels */}
            <div className="pt-6 mt-6 border-t border-white/10 space-y-3">
              <a
                href={`https://wa.me/${COMPANY_INFO.whatsappNumber}?text=${whatsappText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 rounded-xl bg-[#25D366]/15 hover:bg-[#25D366]/25 border border-[#25D366]/40 text-[#6ee7b7] text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                {t.whatsappCta} (+995 595 485 959)
              </a>

              <div>
                <div className="text-[10px] font-mono-tech uppercase tracking-widest text-slate-500 mb-2">
                  {t.callDirect}
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  {COMPANY_INFO.phones.map((ph) => (
                    <a
                      key={ph}
                      href={`tel:${ph.replace(/\s+/g, "")}`}
                      className="flex items-center justify-between px-3 py-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-xs font-mono-tech text-slate-300"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-[#2A8CE6]" />
                        {ph}
                      </span>
                      <span className="text-[10px] text-slate-500">TBILISI</span>
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
