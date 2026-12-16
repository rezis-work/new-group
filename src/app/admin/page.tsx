"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Lock,
  LogOut,
  Building2,
  Users,
  Layers,
  DollarSign,
  ArrowUpRight,
  CheckCircle2,
  RefreshCw,
  Trash2,
  Mail,
  MessageCircle,
  Save,
  ShieldCheck,
  Bot,
} from "lucide-react";
import type {
  ApartmentUnit,
  DeliveryFrame,
  ProjectData,
  ProjectStatus,
  UnitStatus,
} from "@/data/projects";
import type {
  AIConversationRecord,
  LeadRecord,
  SubscriberRecord,
} from "@/lib/rustApi";

interface DashboardData {
  kpis: {
    totalUnits: number;
    availableUnits: number;
    reservedUnits: number;
    soldUnits: number;
    availableValueUsd: number;
    newLeadsCount: number;
    totalLeadsCount: number;
    subscribersCount: number;
    aiRunsCount: number;
  };
  projects: (ProjectData & { availableUnits: number })[];
  leads: LeadRecord[];
  subscribers: SubscriberRecord[];
  aiLogs: AIConversationRecord[];
}

export default function AdminPortalPage() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");

  // Login form
  const [email, setEmail] = useState("admin@newgroup.ge");
  const [password, setPassword] = useState("NewGroup2026!");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  // Dashboard data
  const [tab, setTab] = useState<
    "inventory" | "leads" | "projects" | "subscribers" | "ai"
  >("inventory");
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Inventory manager state
  const [selectedSlug, setSelectedSlug] = useState("universiteti");
  const [floorFilter, setFloorFilter] = useState<number | "ALL">("ALL");
  const [units, setUnits] = useState<ApartmentUnit[]>([]);
  const [loadingUnits, setLoadingUnits] = useState(false);
  const [savingUnitId, setSavingUnitId] = useState<string | null>(null);

  // Project inline edits
  const [projectDrafts, setProjectDrafts] = useState<
    Record<
      string,
      {
        priceFromPerSqmUsd: number;
        endDate: string;
        status: ProjectStatus;
        deliveryCondition: DeliveryFrame;
      }
    >
  >({});

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/dashboard", { cache: "no-store" });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (res.ok) {
        const json = (await res.json()) as DashboardData;
        setData(json);
        const drafts: typeof projectDrafts = {};
        for (const p of json.projects) {
          drafts[p.slug] = {
            priceFromPerSqmUsd: p.priceFromPerSqmUsd,
            endDate: p.endDate,
            status: p.status,
            deliveryCondition: p.deliveryCondition,
          };
        }
        setProjectDrafts(drafts);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchProjectUnits = useCallback(async (slug: string) => {
    setLoadingUnits(true);
    try {
      const res = await fetch(`/api/projects/${slug}`, { cache: "no-store" });
      if (res.ok) {
        const json = (await res.json()) as { units: ApartmentUnit[] };
        setUnits(json.units);
      }
    } finally {
      setLoadingUnits(false);
    }
  }, []);

  useEffect(() => {
    fetch("/api/admin/auth", { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { authenticated: boolean; email: string | null }) => {
        setAuthenticated(j.authenticated);
        setAdminEmail(j.email ?? "");
        setAuthChecked(true);
        if (j.authenticated) {
          fetchDashboard();
        }
      });
  }, [fetchDashboard]);

  useEffect(() => {
    if (authenticated) {
      fetchProjectUnits(selectedSlug);
      setFloorFilter("ALL");
    }
  }, [authenticated, selectedSlug, fetchProjectUnits]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError("");
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        setLoginError(err.error ?? "Login failed");
        return;
      }
      const json = (await res.json()) as { email: string };
      setAuthenticated(true);
      setAdminEmail(json.email);
      fetchDashboard();
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuthenticated(false);
    setData(null);
  };

  const handleUpdateUnit = async (
    unitId: string,
    patch: { status?: UnitStatus; pricePerSqmUsd?: number }
  ) => {
    setSavingUnitId(unitId);
    try {
      const res = await fetch(`/api/admin/units/${encodeURIComponent(unitId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        await Promise.all([fetchProjectUnits(selectedSlug), fetchDashboard()]);
        showToast("Live 3D inventory updated in SQLite");
      }
    } finally {
      setSavingUnitId(null);
    }
  };

  const handleSaveProject = async (slug: string) => {
    const draft = projectDrafts[slug];
    if (!draft) return;
    const res = await fetch(`/api/admin/projects/${slug}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
    });
    if (res.ok) {
      await fetchDashboard();
      showToast(`Saved ${slug} settings to SQLite`);
    }
  };

  const handleUpdateLeadStatus = async (id: number, status: LeadRecord["status"]) => {
    const res = await fetch(`/api/admin/leads/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await fetchDashboard();
      showToast(`Lead #${id} marked ${status}`);
    }
  };

  const handleDeleteLead = async (id: number) => {
    const res = await fetch(`/api/admin/leads/${id}`, { method: "DELETE" });
    if (res.ok) {
      await fetchDashboard();
      showToast(`Lead #${id} deleted`);
    }
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen pt-28 flex items-center justify-center bg-[#070B11] text-xs font-mono-tech text-slate-400">
        Verifying Sales Portal Session...
      </div>
    );
  }

  // ================= LOGIN GATE =================
  if (!authenticated) {
    return (
      <div className="min-h-screen pt-28 pb-20 px-4 flex items-center justify-center arch-grid-bg">
        <div className="w-full max-w-md glass-panel-gold rounded-3xl p-8 space-y-6">
          <div className="space-y-2 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#D9B682]/15 border border-[#D9B682]/40 flex items-center justify-center mx-auto">
              <Lock className="w-5 h-5 text-[#D9B682]" />
            </div>
            <div className="text-[10px] font-mono-tech uppercase tracking-[0.25em] text-[#D9B682]">
              LLC NEW GROUP • INTERNAL CRM
            </div>
            <h1 className="font-display text-2xl font-semibold text-white">
              Sales & 3D Inventory Admin
            </h1>
            <p className="text-xs text-slate-400">
              Manage real-time apartment availability, pricing, and Concierge leads synced directly with the 3D towers.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-[11px] font-mono-tech uppercase text-slate-400 mb-1.5">
                Admin Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-[#080C12] border border-white/12 text-sm text-white focus:outline-none focus:border-[#D9B682]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono-tech uppercase text-slate-400 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-[#080C12] border border-white/12 text-sm text-white focus:outline-none focus:border-[#D9B682]"
              />
            </div>

            {loginError && (
              <div className="text-xs text-rose-300 bg-rose-500/15 border border-rose-500/30 rounded-xl px-3.5 py-2.5">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#D9B682] to-[#c49c64] hover:brightness-110 text-[#080C12] font-semibold text-sm transition-all cursor-pointer disabled:opacity-60"
            >
              {loggingIn ? "Signing In..." : "Enter Sales Portal"}
            </button>
          </form>

          <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 text-[11px] font-mono-tech text-slate-400 space-y-1">
            <div className="text-[#D9B682] uppercase">Default Local Credentials</div>
            <div>Email: admin@newgroup.ge</div>
            <div>Password: NewGroup2026!</div>
          </div>
        </div>
      </div>
    );
  }

  // ================= AUTHENTICATED ADMIN DASHBOARD =================
  const floorsList = Array.from(new Set(units.map((u) => u.floor))).sort(
    (a, b) => b - a
  );
  const filteredUnits =
    floorFilter === "ALL"
      ? units
      : units.filter((u) => u.floor === floorFilter);

  return (
    <div className="min-h-screen pt-24 pb-20 bg-[#070B11]">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 glass-panel-gold rounded-xl px-4 py-3 flex items-center gap-2.5 text-xs font-mono-tech text-white shadow-2xl">
          <CheckCircle2 className="w-4 h-4 text-[#22C58B]" />
          <span>{toast}</span>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Top Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
          <div>
            <div className="inline-flex items-center gap-2 text-[10px] font-mono-tech uppercase tracking-[0.22em] text-[#22C58B]">
              <ShieldCheck className="w-3.5 h-3.5" />
              RUST AXUM ENGINE (:8080) • SQLITE WAL • {adminEmail}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white mt-1">
              New Group Sales & 3D Control Center
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                fetchDashboard();
                fetchProjectUnits(selectedSlug);
              }}
              className="px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-xs font-mono-tech text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              Sync
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-xs font-mono-tech text-rose-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </button>
          </div>
        </div>

        {/* Executive KPI Cards */}
        {data && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="glass-panel rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs font-mono-tech text-slate-400">
                <span>AVAILABLE UNITS</span>
                <Layers className="w-4 h-4 text-[#22C58B]" />
              </div>
              <div className="font-display text-3xl font-bold text-[#22C58B] mt-2">
                {data.kpis.availableUnits}
              </div>
              <div className="text-[11px] font-mono-tech text-slate-400 mt-1">
                {data.kpis.reservedUnits} reserved • {data.kpis.soldUnits} sold
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs font-mono-tech text-slate-400">
                <span>OPEN INVENTORY</span>
                <DollarSign className="w-4 h-4 text-[#D9B682]" />
              </div>
              <div className="font-display text-3xl font-bold text-[#D9B682] mt-2">
                ${(data.kpis.availableValueUsd / 1_000_000).toFixed(1)}M
              </div>
              <div className="text-[11px] font-mono-tech text-slate-400 mt-1">
                Across 8 active Tbilisi towers
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs font-mono-tech text-slate-400">
                <span>CONCIERGE LEADS</span>
                <Users className="w-4 h-4 text-[#2A8CE6]" />
              </div>
              <div className="font-display text-3xl font-bold text-white mt-2">
                {data.kpis.totalLeadsCount}
              </div>
              <div className="text-[11px] font-mono-tech text-[#7ec4ff] mt-1">
                {data.kpis.newLeadsCount} awaiting callback
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs font-mono-tech text-slate-400">
                <span>SUBSCRIBERS</span>
                <Mail className="w-4 h-4 text-[#D9B682]" />
              </div>
              <div className="font-display text-3xl font-bold text-white mt-2">
                {data.kpis.subscribersCount}
              </div>
              <div className="text-[11px] font-mono-tech text-slate-400 mt-1">
                Pre-sale launch alerts
              </div>
            </div>
          </div>
        )}

        {/* Section Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-white/10 pb-4">
          {(
            [
              { id: "inventory", label: "3D Live Inventory", icon: Building2 },
              {
                id: "leads",
                label: `Leads & Reservations (${data?.leads.length ?? 0})`,
                icon: Users,
              },
              { id: "projects", label: "Projects & Pricing (16)", icon: Layers },
              {
                id: "subscribers",
                label: `Newsletter (${data?.subscribers.length ?? 0})`,
                icon: Mail,
              },
              {
                id: "ai",
                label: `LangGraph AI (${data?.aiLogs?.length ?? 0})`,
                icon: Bot,
              },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-4 py-2.5 rounded-xl text-xs font-mono-tech inline-flex items-center gap-2 transition-all cursor-pointer ${
                  tab === item.id
                    ? "bg-[#D9B682] text-[#080C12] font-bold"
                    : "bg-white/[0.04] text-slate-300 border border-white/10 hover:text-white"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* ================= TAB 1: LIVE 3D INVENTORY MANAGER ================= */}
        {tab === "inventory" && data && (
          <div className="space-y-5">
            <div className="glass-panel rounded-2xl p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={selectedSlug}
                  onChange={(e) => setSelectedSlug(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl bg-[#080C12] border border-white/15 text-xs font-mono-tech text-white focus:outline-none focus:border-[#D9B682]"
                >
                  {data.projects.map((p) => (
                    <option key={p.slug} value={p.slug}>
                      {p.title.en} ({p.status} • {p.availableUnits} free • {p.soldPercentage}% sold)
                    </option>
                  ))}
                </select>

                <select
                  value={floorFilter === "ALL" ? "ALL" : String(floorFilter)}
                  onChange={(e) =>
                    setFloorFilter(
                      e.target.value === "ALL" ? "ALL" : Number(e.target.value)
                    )
                  }
                  className="px-3.5 py-2.5 rounded-xl bg-[#080C12] border border-white/15 text-xs font-mono-tech text-white focus:outline-none focus:border-[#D9B682]"
                >
                  <option value="ALL">All Floors ({units.length} units)</option>
                  {floorsList.map((f) => (
                    <option key={f} value={f}>
                      Floor {String(f).padStart(2, "0")}
                    </option>
                  ))}
                </select>
              </div>

              <Link
                href={`/projects/${selectedSlug}`}
                className="px-4 py-2.5 rounded-xl bg-[#2A8CE6]/20 hover:bg-[#2A8CE6]/30 border border-[#2A8CE6]/45 text-xs font-mono-tech text-[#7ec4ff] inline-flex items-center justify-center gap-1.5"
              >
                Inspect Live Changes in 3D <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="glass-panel rounded-2xl overflow-hidden">
              <div className="overflow-x-auto max-h-[560px]">
                <table className="w-full text-left text-xs font-mono-tech">
                  <thead className="bg-[#0D1522] text-slate-400 uppercase sticky top-0 z-10 border-b border-white/10">
                    <tr>
                      <th className="py-3.5 px-4">Unit</th>
                      <th className="py-3.5 px-4">Specs</th>
                      <th className="py-3.5 px-4">$/m²</th>
                      <th className="py-3.5 px-4">Total USD</th>
                      <th className="py-3.5 px-4">Live Status (Syncs 3D X-Ray)</th>
                      <th className="py-3.5 px-4 text-right">3D View</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/8">
                    {loadingUnits ? (
                      <tr>
                        <td colSpan={6} className="py-10 text-center text-slate-400">
                          Loading live units from SQLite...
                        </td>
                      </tr>
                    ) : (
                      filteredUnits.slice(0, 80).map((u) => (
                        <tr key={u.id} className="hover:bg-white/[0.02]">
                          <td className="py-3 px-4 font-bold text-white">
                            F{String(u.floor).padStart(2, "0")} • Flat #{u.flatNumber}
                            {u.sketchfabEmbedUrl && (
                              <span className="ml-2 px-1.5 py-0.5 rounded bg-[#2A8CE6]/20 text-[#7ec4ff] text-[9px]">
                                SKETCHFAB
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-slate-300">
                            {u.areaSqm} m² • {u.rooms}R • {u.orientation}
                          </td>
                          <td className="py-3 px-4">
                            <input
                              type="number"
                              defaultValue={u.pricePerSqmUsd}
                              onBlur={(e) => {
                                const v = Number(e.target.value);
                                if (v > 300 && v !== u.pricePerSqmUsd) {
                                  handleUpdateUnit(u.id, { pricePerSqmUsd: v });
                                }
                              }}
                              className="w-24 px-2 py-1 rounded bg-[#080C12] border border-white/12 text-white text-xs"
                            />
                          </td>
                          <td className="py-3 px-4 text-[#D9B682] font-semibold">
                            ${u.totalPriceUsd.toLocaleString()}
                          </td>
                          <td className="py-3 px-4">
                            <div className="inline-flex rounded-lg bg-[#080C12] p-0.5 border border-white/10 gap-1">
                              {(["AVAILABLE", "RESERVED", "SOLD"] as UnitStatus[]).map(
                                (st) => (
                                  <button
                                    key={st}
                                    type="button"
                                    disabled={savingUnitId === u.id}
                                    onClick={() => handleUpdateUnit(u.id, { status: st })}
                                    className={`px-2.5 py-1 rounded-md text-[10px] transition-all cursor-pointer ${
                                      u.status === st
                                        ? st === "AVAILABLE"
                                          ? "bg-[#22C58B] text-[#080C12] font-bold"
                                          : st === "RESERVED"
                                            ? "bg-amber-400 text-[#080C12] font-bold"
                                            : "bg-slate-600 text-white font-bold"
                                        : "text-slate-400 hover:text-white"
                                    }`}
                                  >
                                    {st}
                                  </button>
                                )
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <Link
                              href={`/projects/${u.projectSlug}?floor=${u.floor}&flat=${u.flatNumber}`}
                              className="inline-flex items-center gap-1 text-[#D9B682] hover:underline"
                            >
                              3D <ArrowUpRight className="w-3.5 h-3.5" />
                            </Link>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 2: LEADS & RESERVATIONS CRM ================= */}
        {tab === "leads" && data && (
          <div className="space-y-3">
            {data.leads.length === 0 ? (
              <div className="glass-panel rounded-2xl p-10 text-center text-sm text-slate-400">
                No inquiries received yet. Submit a Concierge or Contact form to see it appear live here.
              </div>
            ) : (
              data.leads.map((lead) => (
                <div
                  key={lead.id}
                  className="glass-panel rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-base font-semibold text-white">
                        {lead.name}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-white/[0.06] text-[10px] font-mono-tech uppercase text-slate-300">
                        {lead.source}
                      </span>
                      <span className="text-xs font-mono-tech text-[#22C58B]">
                        {lead.phone}
                      </span>
                      {lead.email && (
                        <span className="text-xs text-slate-400">{lead.email}</span>
                      )}
                    </div>

                    {lead.projectTitle && (
                      <div className="text-xs font-mono-tech text-[#D9B682]">
                        {lead.projectTitle}
                        {lead.floor ? ` • Floor ${lead.floor}` : ""}
                        {lead.flatNumber ? ` • Flat #${lead.flatNumber}` : ""}
                        {lead.areaSqm ? ` (${lead.areaSqm} m²)` : ""}
                        {lead.priceUsd ? ` • $${lead.priceUsd.toLocaleString()}` : ""}
                      </div>
                    )}

                    {lead.planSummary && (
                      <div className="text-[11px] font-mono-tech text-[#7ec4ff]">
                        Plan: {lead.planSummary}
                      </div>
                    )}

                    {lead.message && (
                      <p className="text-xs text-slate-300 leading-relaxed pt-0.5">
                        “{lead.message}”
                      </p>
                    )}

                    <div className="text-[10px] font-mono-tech text-slate-500">
                      #{lead.id} • {lead.createdAt}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <select
                      value={lead.status}
                      onChange={(e) =>
                        handleUpdateLeadStatus(
                          lead.id,
                          e.target.value as LeadRecord["status"]
                        )
                      }
                      className="px-3 py-2 rounded-xl bg-[#080C12] border border-white/15 text-xs font-mono-tech text-white focus:outline-none focus:border-[#D9B682]"
                    >
                      <option value="NEW">NEW</option>
                      <option value="CONTACTED">CONTACTED</option>
                      <option value="VIEWING">VIEWING SCHEDULED</option>
                      <option value="CLOSED">CLOSED WON</option>
                    </select>

                    <a
                      href={`https://wa.me/${lead.phone.replace(/[^0-9]/g, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 rounded-xl bg-[#25D366]/15 hover:bg-[#25D366]/25 border border-[#25D366]/40 text-[#6ee7b7]"
                      title="Reply on WhatsApp"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </a>

                    <button
                      type="button"
                      onClick={() => handleDeleteLead(lead.id)}
                      className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 cursor-pointer"
                      title="Delete Lead"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* ================= TAB 3: PROJECTS & PRICING ================= */}
        {tab === "projects" && data && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.projects.map((p) => {
              const draft = projectDrafts[p.slug];
              if (!draft) return null;
              return (
                <div key={p.slug} className="glass-panel rounded-2xl p-5 space-y-4">
                  <div className="flex items-center gap-3.5">
                    <img
                      src={p.heroImage}
                      alt={p.title.en}
                      className="w-16 h-16 rounded-xl object-cover border border-white/10"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-display text-sm font-semibold text-white truncate">
                        {p.title.en}
                      </div>
                      <div className="text-[11px] font-mono-tech text-slate-400">
                        {p.floors}F • {p.availableUnits} free • {p.soldPercentage}% sold
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs font-mono-tech">
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">
                        Base $/m²
                      </label>
                      <input
                        type="number"
                        value={draft.priceFromPerSqmUsd}
                        onChange={(e) =>
                          setProjectDrafts((prev) => ({
                            ...prev,
                            [p.slug]: {
                              ...prev[p.slug],
                              priceFromPerSqmUsd: Number(e.target.value),
                            },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-lg bg-[#080C12] border border-white/12 text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">
                        Handover Date
                      </label>
                      <input
                        type="text"
                        value={draft.endDate}
                        onChange={(e) =>
                          setProjectDrafts((prev) => ({
                            ...prev,
                            [p.slug]: { ...prev[p.slug], endDate: e.target.value },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-lg bg-[#080C12] border border-white/12 text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">
                        Status
                      </label>
                      <select
                        value={draft.status}
                        onChange={(e) =>
                          setProjectDrafts((prev) => ({
                            ...prev,
                            [p.slug]: {
                              ...prev[p.slug],
                              status: e.target.value as ProjectStatus,
                            },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-lg bg-[#080C12] border border-white/12 text-white"
                      >
                        <option value="ACTIVE">ACTIVE</option>
                        <option value="COMPLETED">COMPLETED</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">
                        Delivery Frame
                      </label>
                      <select
                        value={draft.deliveryCondition}
                        onChange={(e) =>
                          setProjectDrafts((prev) => ({
                            ...prev,
                            [p.slug]: {
                              ...prev[p.slug],
                              deliveryCondition: e.target.value as DeliveryFrame,
                            },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-lg bg-[#080C12] border border-white/12 text-white"
                      >
                        <option value="GREEN_FRAME">GREEN FRAME</option>
                        <option value="WHITE_FRAME">WHITE FRAME</option>
                      </select>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSaveProject(p.slug)}
                    className="w-full py-2.5 rounded-xl bg-[#D9B682] hover:bg-[#e7c99b] text-[#080C12] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Save Project to SQLite
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* ================= TAB 4: NEWSLETTER SUBSCRIBERS ================= */}
        {tab === "subscribers" && data && (
          <div className="glass-panel rounded-2xl p-6 space-y-3">
            {data.subscribers.length === 0 ? (
              <div className="text-sm text-slate-400 text-center py-8">
                No newsletter subscribers yet.
              </div>
            ) : (
              data.subscribers.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between py-2.5 px-4 rounded-xl bg-white/[0.03] border border-white/8 text-xs font-mono-tech"
                >
                  <span className="text-white">{s.email}</span>
                  <span className="text-slate-500">{s.createdAt}</span>
                </div>
              ))
            )}
          </div>
        )}

        {/* ================= TAB 5: LANGGRAPH AI CONVERSATION LOGS ================= */}
        {tab === "ai" && data && (
          <div className="space-y-3">
            {!data.aiLogs || data.aiLogs.length === 0 ? (
              <div className="glass-panel rounded-2xl p-10 text-center text-sm text-slate-400">
                No LangGraph AI Advisor conversations logged yet. Open AI Advisor in the top bar and ask a question to see live SQLite traces here.
              </div>
            ) : (
              data.aiLogs.map((log) => (
                <div
                  key={log.id}
                  className="glass-panel rounded-2xl p-5 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tech">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-[#22C58B]/15 border border-[#22C58B]/35 text-[#6ee7b7] uppercase">
                        {log.intent}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-[#2A8CE6]/15 border border-[#2A8CE6]/35 text-[#7ec4ff]">
                        {log.provider}
                      </span>
                      {log.projectSlug && (
                        <span className="text-[#D9B682]">
                          Project: {log.projectSlug}
                        </span>
                      )}
                    </div>
                    <span className="text-slate-500">
                      {log.durationMs}ms • {log.createdAt}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-white">
                    Q: {log.userMessage}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">
                    {log.aiReply}
                  </p>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
