"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  Bot,
  ChevronDown,
  Database,
  KeyRound,
  Search,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import {
  VEYRA_QUICK_PROMPTS,
  VEYRA_SAMPLE_ROLES,
  type RiskLevel,
} from "@/content/appDemos";

const RISK_STYLE: Record<RiskLevel, string> = {
  Critical: "border-rose-300 bg-rose-50 text-rose-800",
  High: "border-amber-300 bg-amber-50 text-amber-800",
  Medium: "border-indigo-200 bg-indigo-50 text-indigo-800",
  Low: "border-emerald-200 bg-emerald-50 text-emerald-800",
};

const BAR_COLOR: Record<RiskLevel, string> = {
  Critical: "bg-[#E62E2D]",
  High: "bg-amber-500",
  Medium: "bg-indigo-500",
  Low: "bg-emerald-500",
};

const MODULES = [
  "All",
  "Payables",
  "General Ledger",
  "Procurement",
  "Security",
] as const;

export function AskVeyraDemo() {
  const [riskFilter, setRiskFilter] = useState<RiskLevel | "All">("All");
  const [moduleFilter, setModuleFilter] = useState<string>("All");
  const [query, setQuery] = useState("");
  const [botAnswer, setBotAnswer] = useState(VEYRA_QUICK_PROMPTS[3].response);
  const [activePromptId, setActivePromptId] = useState("all");
  const [expandedRoleId, setExpandedRoleId] = useState<string | null>("role-1");

  const filteredRoles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return VEYRA_SAMPLE_ROLES.filter((role) => {
      if (riskFilter !== "All" && role.riskLevel !== riskFilter) return false;
      if (moduleFilter !== "All" && role.module !== moduleFilter) return false;
      if (q) {
        const hay = `${role.roleName} ${role.roleCode} ${role.module} ${role.keyPrivileges.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [riskFilter, moduleFilter, query]);

  const metrics = useMemo(() => {
    const totalPrivs = filteredRoles.reduce((acc, r) => acc + r.privileges, 0);
    const totalSod = filteredRoles.reduce((acc, r) => acc + r.sodConflicts, 0);
    const avgRisk = filteredRoles.length
      ? Math.round(
          filteredRoles.reduce((acc, r) => acc + r.riskScore, 0) /
            filteredRoles.length
        )
      : 0;
    return {
      roles: filteredRoles.length,
      privileges: totalPrivs,
      sod: totalSod,
      avgRisk,
    };
  }, [filteredRoles]);

  const riskCounts = useMemo(() => {
    const counts: Record<RiskLevel, number> = {
      Critical: 0,
      High: 0,
      Medium: 0,
      Low: 0,
    };
    for (const r of VEYRA_SAMPLE_ROLES) {
      if (moduleFilter === "All" || r.module === moduleFilter) {
        counts[r.riskLevel] += 1;
      }
    }
    return counts;
  }, [moduleFilter]);

  // SVG Donut segments for privilege breakdown across Oracle Fusion modules
  const donutSegments = useMemo(() => {
    const byMod = new Map<string, number>();
    for (const r of VEYRA_SAMPLE_ROLES) {
      byMod.set(r.module, (byMod.get(r.module) || 0) + r.privileges);
    }
    const palette: Record<string, string> = {
      Payables: "#E62E2D",
      Security: "#1B1464",
      Procurement: "#4F46E5",
      "General Ledger": "#10B981",
    };
    const total = Array.from(byMod.values()).reduce((a, b) => a + b, 0) || 1;
    const radius = 38;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;
    return Array.from(byMod.entries()).map(([mod, val]) => {
      const fraction = val / total;
      const dash = fraction * circumference;
      const seg = {
        mod,
        val,
        pct: Math.round(fraction * 100),
        color: palette[mod] || "#64748B",
        dashArray: `${dash} ${circumference - dash}`,
        dashOffset: -offset,
      };
      offset += dash;
      return seg;
    });
  }, []);

  function runQuickPrompt(id: string) {
    const prompt = VEYRA_QUICK_PROMPTS.find((p) => p.id === id);
    if (!prompt) return;
    setActivePromptId(id);
    setRiskFilter(prompt.filterRisk);
    setModuleFilter(prompt.filterModule);
    setQuery("");
    setBotAnswer(prompt.response);
  }

  return (
    <div className="space-y-4">
      {/* AI Bot Insight Strip */}
      <div className="rounded-xl border border-[#1B1464]/15 bg-gradient-to-r from-[#0D0A3B] via-[#1B1464] to-[#2D248A] p-4 text-white">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E62E2D]/90 text-white">
              <Bot className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-bold sm:text-sm">ASK Veyra AI Bot</p>
              <p className="text-[11px] text-white/75">
                Oracle Fusion Roles, Privileges &amp; Risk Assistant (Sample)
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {VEYRA_QUICK_PROMPTS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => runQuickPrompt(p.id)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  activePromptId === p.id
                    ? "bg-[#E62E2D] text-white"
                    : "bg-white/10 text-white/90 hover:bg-white/20"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
        <p className="mt-3 rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-xs leading-relaxed text-white/95">
          {botAnswer}
        </p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
            <span>Roles Shown</span>
            <Database className="h-3.5 w-3.5 text-[#1B1464]" aria-hidden="true" />
          </div>
          <p className="mt-1 text-xl font-extrabold text-[#0D0A3B]">
            {metrics.roles}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
            <span>Privileges</span>
            <KeyRound className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
          </div>
          <p className="mt-1 text-xl font-extrabold text-[#0D0A3B]">
            {metrics.privileges}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
            <span>SoD Conflicts</span>
            <ShieldAlert className="h-3.5 w-3.5 text-[#E62E2D]" aria-hidden="true" />
          </div>
          <p className="mt-1 text-xl font-extrabold text-[#E62E2D]">
            {metrics.sod}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
            <span>Avg Risk Score</span>
            <BarChart3 className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
          </div>
          <p className="mt-1 text-xl font-extrabold text-[#0D0A3B]">
            {metrics.avgRisk}
            <span className="text-xs font-semibold text-slate-400">/100</span>
          </p>
        </div>
      </div>

      {/* Graphical Analytics Row */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Interactive Risk Distribution Bar Chart */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 lg:col-span-6">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-[#0D0A3B]">
              Roles by Risk Severity (click bar to filter)
            </h4>
            {riskFilter !== "All" ? (
              <button
                type="button"
                onClick={() => setRiskFilter("All")}
                className="text-[11px] font-semibold text-[#E62E2D] hover:underline"
              >
                Clear
              </button>
            ) : null}
          </div>
          <div className="mt-3 space-y-2.5">
            {(["Critical", "High", "Medium", "Low"] as RiskLevel[]).map(
              (level) => {
                const count = riskCounts[level];
                const pct = Math.max(8, Math.round((count / 4) * 100));
                const active = riskFilter === level;
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() =>
                      setRiskFilter(active ? "All" : level)
                    }
                    className={`flex w-full items-center gap-3 rounded-lg px-2 py-1 text-left transition-colors ${
                      active ? "bg-slate-100 ring-1 ring-[#1B1464]/30" : "hover:bg-slate-50"
                    }`}
                  >
                    <span className="w-16 text-xs font-semibold text-slate-700">
                      {level}
                    </span>
                    <span className="h-3 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <span
                        className={`block h-full rounded-full transition-all duration-300 ${BAR_COLOR[level]}`}
                        style={{ width: `${count === 0 ? 0 : pct}%` }}
                      />
                    </span>
                    <span className="w-6 text-right text-xs font-bold text-[#0D0A3B]">
                      {count}
                    </span>
                  </button>
                );
              }
            )}
          </div>
        </div>

        {/* SVG Donut Chart: Privilege Breakdown by Oracle Fusion Module */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:gap-5 lg:col-span-6">
          <div className="relative mx-auto h-28 w-28 shrink-0 sm:mx-0">
            <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
              {donutSegments.map((seg) => (
                <circle
                  key={seg.mod}
                  cx="50"
                  cy="50"
                  r="38"
                  fill="transparent"
                  stroke={seg.color}
                  strokeWidth="12"
                  strokeDasharray={seg.dashArray}
                  strokeDashoffset={seg.dashOffset}
                />
              ))}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-base font-extrabold text-[#0D0A3B]">672</span>
              <span className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">
                Privileges
              </span>
            </div>
          </div>
          <div className="mt-3 flex-1 space-y-1.5 sm:mt-0">
            <h4 className="text-xs font-bold text-[#0D0A3B]">
              Privileges by Module
            </h4>
            {donutSegments.map((seg) => (
              <button
                key={seg.mod}
                type="button"
                onClick={() =>
                  setModuleFilter(moduleFilter === seg.mod ? "All" : seg.mod)
                }
                className={`flex w-full items-center justify-between rounded-md px-2 py-1 text-xs transition-colors ${
                  moduleFilter === seg.mod
                    ? "bg-slate-100 font-bold text-[#0D0A3B]"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <span className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: seg.color }}
                  />
                  {seg.mod}
                </span>
                <span className="font-semibold text-[#0D0A3B]">
                  {seg.val} ({seg.pct}%)
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Filter & Roles Catalog Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3.5 py-2.5">
          <div className="relative min-w-[200px] flex-1">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <label htmlFor="veyra-search" className="sr-only">
              Search Oracle Fusion roles or privileges
            </label>
            <input
              id="veyra-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search role code, name, or privilege..."
              className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#1B1464] focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-1">
            {MODULES.map((mod) => (
              <button
                key={mod}
                type="button"
                onClick={() => setModuleFilter(mod)}
                className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                  moduleFilter === mod
                    ? "bg-[#1B1464] text-white"
                    : "bg-white text-slate-600 ring-1 ring-slate-200 hover:text-[#1B1464]"
                }`}
              >
                {mod}
              </button>
            ))}
          </div>
        </div>

        <div className="max-h-[240px] divide-y divide-slate-200 overflow-y-auto">
          {filteredRoles.length === 0 ? (
            <p className="p-4 text-center text-xs text-slate-500">
              No roles match your current filter. Click &ldquo;Full security summary&rdquo; to reset.
            </p>
          ) : (
            filteredRoles.map((role) => {
              const isOpen = expandedRoleId === role.id;
              return (
                <div key={role.id}>
                  <button
                    type="button"
                    onClick={() => setExpandedRoleId(isOpen ? null : role.id)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[#0D0A3B]">
                        {role.roleName}
                      </p>
                      <p className="truncate font-mono text-[10px] text-slate-500">
                        {role.roleCode} &middot; {role.module}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2.5">
                      <span className="hidden text-[11px] font-medium text-slate-600 sm:inline">
                        {role.privileges} privs &middot; {role.sodConflicts} SoD
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${RISK_STYLE[role.riskLevel]}`}
                      >
                        {role.riskLevel} ({role.riskScore})
                      </span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 text-slate-400 transition-transform ${
                          isOpen ? "rotate-180" : ""
                        }`}
                        aria-hidden="true"
                      />
                    </div>
                  </button>
                  {isOpen ? (
                    <div className="border-t border-slate-100 bg-slate-50/80 px-4 py-2.5 text-xs">
                      <p className="flex items-start gap-1.5 text-slate-700">
                        {role.sodConflicts > 0 ? (
                          <AlertTriangle
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E62E2D]"
                            aria-hidden="true"
                          />
                        ) : (
                          <ShieldCheck
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600"
                            aria-hidden="true"
                          />
                        )}
                        <span>{role.riskSummary}</span>
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {role.keyPrivileges.map((priv) => (
                          <span
                            key={priv}
                            className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-medium text-[#1B1464]"
                          >
                            {priv}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
