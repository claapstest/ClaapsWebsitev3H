"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  FileSearch,
  GraduationCap,
  MapPin,
  Search,
  Sparkles,
  Upload,
} from "lucide-react";
import {
  RECRUIT_EXTRA_RESUME,
  RECRUIT_INITIAL_CANDIDATES,
  type RecruitCandidate,
} from "@/content/appDemos";

const ROLES = [
  "All Roles",
  "AI / ML Engineer",
  "Full-Stack Developer",
  "Oracle Fusion Consultant",
  "Data Engineer",
] as const;

const REC_STYLE: Record<RecruitCandidate["recommendation"], string> = {
  "Strong Fit": "bg-emerald-50 text-emerald-700 border-emerald-200",
  Shortlist: "bg-indigo-50 text-[#1B1464] border-indigo-200",
  Review: "bg-amber-50 text-amber-800 border-amber-200",
};

export function ClaapsRecruitAiDemo() {
  const [candidates, setCandidates] = useState<RecruitCandidate[]>(
    RECRUIT_INITIAL_CANDIDATES
  );
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("All Roles");
  const [minExp, setMinExp] = useState(0);
  const [minScore, setMinScore] = useState(60);
  const [shortlistedIds, setShortlistedIds] = useState<string[]>(["cand-1"]);
  const [selectedId, setSelectedId] = useState<string>("cand-1");
  const [scanning, setScanning] = useState(false);
  const [extraScanned, setExtraScanned] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return candidates
      .filter((c) => {
        if (roleFilter !== "All Roles" && c.role !== roleFilter) return false;
        if (c.experienceYears < minExp) return false;
        if (c.matchScore < minScore) return false;
        if (q) {
          const hay = `${c.name} ${c.role} ${c.location} ${c.skills.join(" ")}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.matchScore - a.matchScore);
  }, [candidates, search, roleFilter, minExp, minScore]);

  const selected =
    filtered.find((c) => c.id === selectedId) || filtered[0] || candidates[0];

  function toggleShortlist(id: string) {
    setShortlistedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function simulateResumeScan() {
    if (scanning || extraScanned) return;
    setScanning(true);
    window.setTimeout(() => {
      setCandidates((prev) => [RECRUIT_EXTRA_RESUME, ...prev]);
      setSelectedId(RECRUIT_EXTRA_RESUME.id);
      setExtraScanned(true);
      setScanning(false);
    }, 1000);
  }

  return (
    <div className="space-y-4">
      {/* AI Filter Controls */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="relative min-w-[200px] flex-1">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <label htmlFor="recruit-search" className="sr-only">
              Filter candidates by skill, name, or city
            </label>
            <input
              id="recruit-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by skill (e.g., Python, Next.js, Oracle Fusion)..."
              className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#1B1464] focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={simulateResumeScan}
            disabled={scanning || extraScanned}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-opacity ${
              extraScanned
                ? "bg-emerald-600 opacity-90"
                : "bg-gradient-to-r from-[#E62E2D] to-[#1B1464] hover:opacity-95"
            }`}
          >
            {scanning ? (
              <>
                <Sparkles className="h-3.5 w-3.5 animate-pulse" aria-hidden="true" />
                Scanning resume...
              </>
            ) : extraScanned ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Sample Resume Added
              </>
            ) : (
              <>
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Simulate Resume Scan
              </>
            )}
          </button>
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-12 sm:items-center">
          <div className="flex flex-wrap gap-1 sm:col-span-6">
            {ROLES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`rounded-md px-2 py-1 text-[10.5px] font-semibold transition-colors ${
                  roleFilter === r
                    ? "bg-[#1B1464] text-white"
                    : "bg-white text-slate-600 ring-1 ring-slate-200 hover:text-[#1B1464]"
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold text-slate-700 sm:col-span-6 sm:justify-end">
            <label className="flex items-center gap-2">
              <span>Min Exp: {minExp}y</span>
              <input
                type="range"
                min={0}
                max={8}
                step={1}
                value={minExp}
                onChange={(e) => setMinExp(Number(e.target.value))}
                className="w-20 accent-[#1B1464]"
              />
            </label>
            <label className="flex items-center gap-2">
              <span>Min Score: {minScore}%</span>
              <input
                type="range"
                min={50}
                max={95}
                step={5}
                value={minScore}
                onChange={(e) => setMinScore(Number(e.target.value))}
                className="w-20 accent-[#E62E2D]"
              />
            </label>
          </div>
        </div>
      </div>

      {/* Results Split View */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="space-y-2 lg:col-span-7">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span>{filtered.length} candidates matched</span>
            <span>{shortlistedIds.length} shortlisted</span>
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
              No candidates match those filters. Lower the minimum score or experience slider.
            </div>
          ) : (
            <div className="max-h-[265px] space-y-2 overflow-y-auto pr-1">
              {filtered.map((cand) => {
                const active = selected?.id === cand.id;
                const isShort = shortlistedIds.includes(cand.id);
                return (
                  <div
                    key={cand.id}
                    onClick={() => setSelectedId(cand.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedId(cand.id);
                      }
                    }}
                    className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border bg-white p-3 transition-all ${
                      active
                        ? "border-[#1B1464] ring-1 ring-[#1B1464]/20 shadow-sm"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#E62E2D] to-[#1B1464] text-xs font-bold text-white">
                        {cand.initials}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-[#0D0A3B]">
                          {cand.name}
                        </p>
                        <p className="truncate text-[11px] text-slate-500">
                          {cand.role} &middot; {cand.experienceYears} yrs exp
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2.5">
                      <div className="text-right">
                        <p className="text-sm font-extrabold text-[#1B1464]">
                          {cand.matchScore}%
                        </p>
                        <p className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">
                          AI Match
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleShortlist(cand.id);
                        }}
                        className={`rounded-lg px-2.5 py-1 text-[10.5px] font-semibold transition-colors ${
                          isShort
                            ? "bg-emerald-600 text-white"
                            : "border border-slate-300 bg-white text-slate-700 hover:border-[#1B1464] hover:text-[#1B1464]"
                        }`}
                      >
                        {isShort ? "Shortlisted" : "Shortlist"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* AI Resume Extraction Panel */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 lg:col-span-5">
          {selected ? (
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#E62E2D]">
                    <FileSearch className="h-3 w-3" aria-hidden="true" />
                    AI Resume Summary
                  </p>
                  <h4 className="mt-1 text-base font-bold text-[#0D0A3B]">
                    {selected.name}
                  </h4>
                  <p className="text-xs text-slate-600">{selected.role}</p>
                </div>
                <span
                  className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${REC_STYLE[selected.recommendation]}`}
                >
                  {selected.recommendation}
                </span>
              </div>

              <div className="flex flex-wrap gap-3 text-[11px] text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-[#1B1464]" aria-hidden="true" />
                  {selected.location}
                </span>
                <span className="inline-flex items-center gap-1">
                  <GraduationCap
                    className="h-3 w-3 text-[#1B1464]"
                    aria-hidden="true"
                  />
                  {selected.education}
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-semibold">
                  <span className="text-slate-600">AI Fit Score</span>
                  <span className="text-[#1B1464]">{selected.matchScore}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#E62E2D] to-[#1B1464] transition-all duration-300"
                    style={{ width: `${selected.matchScore}%` }}
                  />
                </div>
              </div>

              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Extracted Key Highlight
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-700">
                  {selected.highlight}
                </p>
              </div>

              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Parsed Skills
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {selected.skills.map((sk) => (
                    <span
                      key={sk}
                      className="rounded-md border border-[#1B1464]/15 bg-[#EEF2FF] px-2 py-0.5 text-[10.5px] font-semibold text-[#1B1464]"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
