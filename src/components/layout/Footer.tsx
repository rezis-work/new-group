"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, MapPin, Phone, Mail, CheckCircle2 } from "lucide-react";
import { COMPANY_INFO, BRAND_ASSETS } from "@/data/projects";
import { TRANSLATIONS } from "@/data/translations";
import { useAppStore } from "@/store/useAppStore";

export function Footer() {
  const { lang } = useAppStore();
  const t = TRANSLATIONS[lang];
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    await fetch("/api/newsletter", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    setSubscribed(true);
    setEmail("");
  };

  return (
    <footer className="relative bg-[#05080D] border-t border-white/10 overflow-hidden">
      {/* Subtle architectural watermark */}
      <div className="pointer-events-none select-none absolute -bottom-10 inset-x-0 text-center font-display text-[14vw] font-bold leading-none watermark-stroke opacity-60">
        NEW GROUP
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-14 border-b border-white/10">
          {/* Brand & Newsletter */}
          <div className="md:col-span-5 space-y-5">
            <div>
              <div className="font-display text-xl font-semibold tracking-[0.16em] text-white">
                NEW GROUP
              </div>
              <p className="text-sm text-slate-400 mt-2 max-w-md leading-relaxed">
                {t.footer.tagline}
              </p>
            </div>

            <div className="pt-2">
              <div className="text-xs font-mono-tech uppercase tracking-widest text-[#D9B682] mb-2.5">
                {t.footer.newsletterTitle}
              </div>
              {subscribed ? (
                <div className="flex items-center gap-2 text-sm text-[#22C58B] py-2.5 px-4 rounded-xl bg-[#22C58B]/10 border border-[#22C58B]/30">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{t.footer.subscribed}</span>
                </div>
              ) : (
                <form onSubmit={handleSubscribe} className="flex gap-2 max-w-md">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t.footer.newsletterPlaceholder}
                    className="flex-1 px-4 py-2.5 rounded-xl bg-white/[0.05] border border-white/12 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#D9B682]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2.5 rounded-xl bg-[#D9B682] hover:bg-[#e5c696] text-[#080C12] text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    {t.footer.newsletterBtn}
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* Navigation */}
          <div className="md:col-span-3 space-y-3">
            <div className="text-xs font-mono-tech uppercase tracking-widest text-slate-500">
              Navigation
            </div>
            <ul className="space-y-2.5 text-sm">
              {[
                { href: "/", label: t.nav.home },
                { href: "/projects", label: t.nav.projects },
                { href: "/projects/universiteti", label: "New Group University 3D" },
                { href: "/projects/paliashvili", label: "New Group Paliashvili 3D" },
                { href: "/about", label: t.nav.about },
                { href: "/contact", label: t.nav.contact },
              ].map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-slate-300 hover:text-[#D9B682] transition-colors inline-flex items-center gap-1"
                  >
                    <span>{link.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Direct Contact & Partner */}
          <div className="md:col-span-4 space-y-4">
            <div className="text-xs font-mono-tech uppercase tracking-widest text-slate-500">
              {t.contact.hqTitle}
            </div>
            <div className="space-y-2.5 text-sm text-slate-300">
              <Link
                href="/contact"
                className="flex items-start gap-2.5 hover:text-[#D9B682] transition-colors"
              >
                <MapPin className="w-4 h-4 text-[#D9B682] shrink-0 mt-0.5" />
                <span>{COMPANY_INFO.address[lang]}</span>
              </Link>
              <a
                href={`mailto:${COMPANY_INFO.email}`}
                className="flex items-center gap-2.5 hover:text-[#D9B682] transition-colors"
              >
                <Mail className="w-4 h-4 text-[#2A8CE6] shrink-0" />
                <span>{COMPANY_INFO.email}</span>
              </a>
              <div className="flex flex-wrap gap-x-4 gap-y-1.5 pt-1">
                {COMPANY_INFO.phones.map((ph) => (
                  <a
                    key={ph}
                    href={`tel:${ph.replace(/\s+/g, "")}`}
                    className="inline-flex items-center gap-1.5 text-xs font-mono-tech text-slate-300 hover:text-white transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#22C58B]" />
                    {ph}
                  </a>
                ))}
              </div>
            </div>

            <div className="pt-3 flex items-center gap-3">
              <a
                href={COMPANY_INFO.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/10 border border-white/10 text-xs text-slate-300 inline-flex items-center gap-1"
              >
                Facebook <ArrowUpRight className="w-3 h-3" />
              </a>
              <a
                href={COMPANY_INFO.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/10 border border-white/10 text-xs text-slate-300 inline-flex items-center gap-1"
              >
                Instagram <ArrowUpRight className="w-3 h-3" />
              </a>
              <a
                href={COMPANY_INFO.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg bg-[#25D366]/15 hover:bg-[#25D366]/25 border border-[#25D366]/35 text-xs text-[#6ee7b7] inline-flex items-center gap-1"
              >
                WhatsApp <ArrowUpRight className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Legal & GT Development Attribution */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div>{t.footer.rights}</div>
          <div className="flex items-center gap-5">
            <a
              href={BRAND_ASSETS.gtDevelopmentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-slate-400 hover:text-white transition-colors"
            >
              <span className="text-[10px] uppercase tracking-widest">
                {t.stats.sponsoredBy}:
              </span>
              <span className="font-mono-tech font-semibold text-[#D9B682]">
                GT DEVELOPMENT
              </span>
            </a>
            <Link href="/admin" className="hover:text-[#D9B682] transition-colors font-mono-tech">
              Admin CRM
            </Link>
            <Link href="/about" className="hover:text-slate-300 transition-colors">
              {t.footer.terms}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
