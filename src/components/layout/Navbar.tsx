"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Search, Sparkles, Globe, Bot } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { TRANSLATIONS } from "@/data/translations";

function NewGroupMark() {
  return (
    <svg
      width="36"
      height="30"
      viewBox="0 0 39 31"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
    >
      <path
        d="M3 29V9.5L13.5 3V29"
        stroke="#D9B682"
        strokeWidth="2.2"
        strokeLinecap="square"
      />
      <path
        d="M13.5 29V11L25.5 5.5V29"
        stroke="#2A8CE6"
        strokeWidth="2.2"
        strokeLinecap="square"
      />
      <path
        d="M25.5 29V14.5L36 10.5V29"
        stroke="#F4F6F9"
        strokeWidth="2"
        strokeLinecap="square"
      />
      <line x1="1" y1="29.5" x2="38" y2="29.5" stroke="#D9B682" strokeWidth="1.5" />
    </svg>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const {
    lang,
    toggleLang,
    currency,
    setCurrency,
    openConcierge,
    openFinder,
    openAi,
  } = useAppStore();
  const t = TRANSLATIONS[lang];

  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [mobileOpen]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const links = [
    { href: "/", label: t.nav.home },
    { href: "/projects", label: t.nav.projects },
    { href: "/about", label: t.nav.about },
    { href: "/contact", label: t.nav.contact },
  ];

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
          scrolled
            ? "py-2.5 bg-[#080C12]/88 backdrop-blur-xl border-b border-white/10 shadow-2xl"
            : "py-4 bg-gradient-to-b from-[#080C12]/85 via-[#080C12]/40 to-transparent"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          {/* Brand Logo */}
          <Link href="/" className="flex items-center gap-3 group">
            <NewGroupMark />
            <div className="leading-none">
              <div className="font-display text-sm sm:text-base font-semibold tracking-[0.14em] text-white group-hover:text-[#D9B682] transition-colors">
                NEW GROUP
              </div>
              <div className="text-[10px] tracking-[0.2em] text-slate-400 mt-1">
                {lang === "en" ? "ნიუ გრუპ • TBILISI" : "NEW GROUP • თბილისი"}
              </div>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-1 rounded-full bg-white/[0.04] border border-white/10 px-2 py-1.5 backdrop-blur-md">
            {links.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-4 py-1.5 rounded-full text-xs font-medium tracking-wider uppercase transition-all ${
                    active
                      ? "bg-[#D9B682] text-[#080C12] font-semibold shadow-sm"
                      : "text-slate-300 hover:text-white hover:bg-white/[0.06]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Utility & Conversion Cluster */}
          <div className="flex items-center gap-2">
            {/* LangGraph AI Advisor trigger */}
            <button
              type="button"
              onClick={() => openAi(null)}
              className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium bg-[#22C58B]/12 hover:bg-[#22C58B]/22 border border-[#22C58B]/40 text-[#6ee7b7] transition-all cursor-pointer"
            >
              <Bot className="w-3.5 h-3.5" />
              <span>AI Advisor</span>
            </button>

            {/* Apartment Finder trigger */}
            <button
              type="button"
              onClick={openFinder}
              className="hidden xl:inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-medium bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 text-slate-100 transition-all cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 text-[#D9B682]" />
              <span>{t.nav.finder}</span>
            </button>

            {/* Currency Switcher */}
            <button
              type="button"
              onClick={() => setCurrency(currency === "USD" ? "GEL" : "USD")}
              className="hidden sm:inline-flex items-center px-2.5 py-2 rounded-full text-[11px] font-mono-tech font-semibold bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-slate-200 transition-colors cursor-pointer"
              title="Toggle Currency (USD / GEL)"
            >
              {currency === "USD" ? "$ USD" : "₾ GEL"}
            </button>

            {/* Bilingual EN / KA Switcher */}
            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-[11px] font-mono-tech font-semibold bg-white/[0.05] hover:bg-white/[0.12] border border-white/12 text-white transition-colors cursor-pointer"
              aria-label="Switch language"
            >
              <Globe className="w-3.5 h-3.5 text-[#2A8CE6]" />
              <span>{lang === "en" ? "ENG" : "ქარ"}</span>
            </button>

            {/* Private Concierge Button */}
            <button
              type="button"
              onClick={() => openConcierge(null)}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-gradient-to-r from-[#2A8CE6] to-[#1e6ec0] hover:brightness-110 text-white shadow-lg shadow-[#2A8CE6]/25 transition-all cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t.nav.concierge}</span>
            </button>

            {/* Mobile Menu Toggle */}
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="lg:hidden p-2 rounded-full bg-white/[0.06] border border-white/10 text-white"
              aria-label="Toggle Menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Full-Screen Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden bg-[#080C12]/97 backdrop-blur-2xl pt-24 px-6 pb-8 flex flex-col justify-between">
          <div className="flex flex-col gap-3">
            {links.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`font-display text-2xl py-3 border-b border-white/10 ${
                    active ? "text-[#D9B682]" : "text-white"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                openAi(null);
              }}
              className="w-full py-3.5 rounded-xl bg-[#22C58B]/20 border border-[#22C58B]/40 text-[#6ee7b7] font-semibold flex items-center justify-center gap-2"
            >
              <Bot className="w-4 h-4" />
              LangGraph AI Advisor
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                openFinder();
              }}
              className="w-full py-3.5 rounded-xl bg-white/10 text-white font-medium flex items-center justify-center gap-2"
            >
              <Search className="w-4 h-4 text-[#D9B682]" />
              {t.nav.finder}
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                openConcierge(null);
              }}
              className="w-full py-3.5 rounded-xl bg-[#2A8CE6] text-white font-semibold flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              {t.nav.concierge}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
