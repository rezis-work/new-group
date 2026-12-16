"use client";

import { useState } from "react";
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  MessageCircle,
  CheckCircle2,
  Send,
} from "lucide-react";
import { COMPANY_INFO, PROJECTS } from "@/data/projects";
import { TRANSLATIONS } from "@/data/translations";
import { useAppStore } from "@/store/useAppStore";
import { TbilisiAtlasSection } from "@/components/home/TbilisiAtlasSection";

export default function ContactPage() {
  const { lang } = useAppStore();
  const tc = TRANSLATIONS[lang].contact;
  const tform = TRANSLATIONS[lang].concierge;

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [projectSlug, setProjectSlug] = useState("universiteti");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    const chosen = PROJECTS.find((p) => p.slug === projectSlug);
    await fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source: "contact",
        name,
        phone,
        email,
        message,
        projectSlug,
        projectTitle: chosen?.title.en ?? null,
      }),
    });
    setSent(true);
  };

  return (
    <div className="min-h-screen pt-28 bg-[#080C12]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 space-y-14">
        {/* Heading */}
        <div className="max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-2 text-xs font-mono-tech uppercase tracking-[0.25em] text-[#D9B682]">
            <span className="w-8 h-px bg-[#D9B682]" />
            {tc.eyebrow}
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold text-white leading-tight">
            {tc.title}
          </h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            {tc.subtitle}
          </p>
        </div>

        {/* Contact Details + Direct Inquiry Form */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-4">
            <div className="glass-panel rounded-3xl p-6 space-y-5">
              <div className="text-xs font-mono-tech uppercase tracking-widest text-[#D9B682]">
                {tc.hqTitle}
              </div>

              <div className="space-y-4 text-sm">
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-[#D9B682] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-white font-medium">
                      {COMPANY_INFO.address[lang]}
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      Saburtalo • Qavtaradze 60 Complex
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Clock className="w-5 h-5 text-[#2A8CE6] shrink-0" />
                  <span className="text-slate-300">{tc.hours}</span>
                </div>

                <a
                  href={`mailto:${COMPANY_INFO.email}`}
                  className="flex items-center gap-3 text-slate-200 hover:text-[#D9B682] transition-colors"
                >
                  <Mail className="w-5 h-5 text-[#2A8CE6] shrink-0" />
                  <span>{COMPANY_INFO.email}</span>
                </a>
              </div>

              <div className="pt-4 border-t border-white/10 space-y-2">
                {COMPANY_INFO.phones.map((ph) => (
                  <a
                    key={ph}
                    href={`tel:${ph.replace(/\s+/g, "")}`}
                    className="flex items-center justify-between px-4 py-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/8 text-sm font-mono-tech text-white transition-colors"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Phone className="w-4 h-4 text-[#22C58B]" />
                      {ph}
                    </span>
                    <span className="text-[10px] text-slate-400">CALL</span>
                  </a>
                ))}
              </div>

              <a
                href={COMPANY_INFO.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3.5 rounded-xl bg-[#25D366]/15 hover:bg-[#25D366]/25 border border-[#25D366]/40 text-[#6ee7b7] text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                {tform.whatsappCta}
              </a>
            </div>
          </div>

          {/* Direct Consultation Form */}
          <div className="lg:col-span-7">
            <div className="glass-panel-gold rounded-3xl p-6 sm:p-8">
              {sent ? (
                <div className="py-12 text-center space-y-4">
                  <CheckCircle2 className="w-12 h-12 text-[#22C58B] mx-auto" />
                  <h2 className="font-display text-2xl text-white">
                    {tform.successTitle}
                  </h2>
                  <p className="text-sm text-slate-300 max-w-md mx-auto">
                    {tform.successBody}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSent(false);
                      setName("");
                      setPhone("");
                      setEmail("");
                      setMessage("");
                    }}
                    className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer"
                  >
                    Send Another Inquiry
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-mono-tech uppercase tracking-wider text-slate-400 mb-1.5">
                        {tform.name} *
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Nino Kapanadze"
                        className="w-full px-4 py-3 rounded-xl bg-[#080C12]/80 border border-white/12 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#D9B682]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono-tech uppercase tracking-wider text-slate-400 mb-1.5">
                        {tform.phone} *
                      </label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+995 5XX XXX XXX"
                        className="w-full px-4 py-3 rounded-xl bg-[#080C12]/80 border border-white/12 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#D9B682]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-mono-tech uppercase tracking-wider text-slate-400 mb-1.5">
                        {tform.email}
                      </label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@company.ge"
                        className="w-full px-4 py-3 rounded-xl bg-[#080C12]/80 border border-white/12 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#D9B682]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono-tech uppercase tracking-wider text-slate-400 mb-1.5">
                        Project of Interest
                      </label>
                      <select
                        value={projectSlug}
                        onChange={(e) => setProjectSlug(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl bg-[#080C12]/80 border border-white/12 text-sm text-white focus:outline-none focus:border-[#D9B682]"
                      >
                        {PROJECTS.filter((p) => p.status === "ACTIVE").map((p) => (
                          <option key={p.slug} value={p.slug}>
                            {p.title[lang]} ({p.districtLabel[lang]})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-mono-tech uppercase tracking-wider text-slate-400 mb-1.5">
                      {tform.message}
                    </label>
                    <textarea
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Preferred floor, room count, or private viewing date..."
                      className="w-full px-4 py-3 rounded-xl bg-[#080C12]/80 border border-white/12 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#D9B682] resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#D9B682] to-[#c49c64] hover:brightness-110 text-[#080C12] font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#D9B682]/20 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>{tform.submit}</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Interactive 3D Tbilisi Atlas (Replaces Google My Maps iframe) */}
      <TbilisiAtlasSection />
    </div>
  );
}
