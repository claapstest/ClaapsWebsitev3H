"use client";

import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  PhoneCall,
  PhoneIncoming,
  PhoneOff,
  PhoneOutgoing,
  RotateCcw,
} from "lucide-react";
import {
  CALLING_DEMO_RECORDS,
  type DemoCallRecord,
} from "@/content/appDemos";

type CallState = "idle" | "dialing" | "connected" | "completed";

export function CallingAiAgentDemo() {
  const [direction, setDirection] = useState<"outbound" | "inbound">("outbound");
  const [selectedId, setSelectedId] = useState<string>("call-out-1");
  const [callState, setCallState] = useState<CallState>("idle");
  const [elapsedSec, setElapsedSec] = useState(0);
  const [visibleLines, setVisibleLines] = useState(0);
  const [completedIds, setCompletedIds] = useState<string[]>(["call-out-3"]);

  const timersRef = useRef<number[]>([]);
  const intervalRef = useRef<number | null>(null);

  const visibleList = CALLING_DEMO_RECORDS.filter(
    (c) => c.direction === direction
  );
  const selected: DemoCallRecord =
    CALLING_DEMO_RECORDS.find((c) => c.id === selectedId) || visibleList[0];

  function clearCallTimers() {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }

  useEffect(() => {
    return () => clearCallTimers();
  }, []);

  function startDemoCall(record: DemoCallRecord) {
    clearCallTimers();
    setSelectedId(record.id);
    setElapsedSec(0);
    setVisibleLines(0);
    setCallState("dialing");

    const t1 = window.setTimeout(() => {
      setCallState("connected");
      setVisibleLines(1);
      intervalRef.current = window.setInterval(() => {
        setElapsedSec((prev) => prev + 1);
      }, 1000);
    }, 650);

    const t2 = window.setTimeout(() => setVisibleLines(2), 2050);
    const t3 = window.setTimeout(() => setVisibleLines(3), 3600);
    const t4 = window.setTimeout(() => {
      if (intervalRef.current !== null) {
        window.clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      setCallState("completed");
      setCompletedIds((prev) =>
        prev.includes(record.id) ? prev : [...prev, record.id]
      );
    }, 5000);

    timersRef.current = [t1, t2, t3, t4];
  }

  function endCall() {
    clearCallTimers();
    setCallState(visibleLines > 0 ? "completed" : "idle");
  }

  function switchDirection(next: "outbound" | "inbound") {
    clearCallTimers();
    setDirection(next);
    const first = CALLING_DEMO_RECORDS.find((c) => c.direction === next);
    if (first) setSelectedId(first.id);
    setCallState("idle");
    setVisibleLines(0);
    setElapsedSec(0);
  }

  const mm = String(Math.floor(elapsedSec / 60)).padStart(2, "0");
  const ss = String(elapsedSec % 60).padStart(2, "0");

  return (
    <div className="space-y-4">
      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
          <button
            type="button"
            onClick={() => switchDirection("outbound")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              direction === "outbound"
                ? "bg-[#1B1464] text-white shadow-sm"
                : "text-slate-600 hover:text-[#1B1464]"
            }`}
          >
            <PhoneOutgoing className="h-3.5 w-3.5" aria-hidden="true" />
            Outbound Call List
          </button>
          <button
            type="button"
            onClick={() => switchDirection("inbound")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              direction === "inbound"
                ? "bg-[#1B1464] text-white shadow-sm"
                : "text-slate-600 hover:text-[#1B1464]"
            }`}
          >
            <PhoneIncoming className="h-3.5 w-3.5" aria-hidden="true" />
            Inbound Queue
          </button>
        </div>

        <span className="text-[11px] font-medium text-slate-500">
          Simulated demo call &middot; Masked sample numbers
        </span>
      </div>

      {/* Main Split View */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Call List */}
        <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white lg:col-span-6">
          <div className="bg-slate-50 px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            {direction === "outbound"
              ? "Sample Campaign Contacts"
              : "Sample Inbound Callers"}
          </div>
          {visibleList.map((rec) => {
            const isSelected = rec.id === selected.id;
            const isDone = completedIds.includes(rec.id);
            const isLive = isSelected && (callState === "dialing" || callState === "connected");
            return (
              <div
                key={rec.id}
                className={`flex items-center justify-between gap-3 px-3.5 py-3 transition-colors ${
                  isSelected ? "bg-[#EEF2FF]/70" : "hover:bg-slate-50"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-xs font-bold text-[#0D0A3B]">
                      {rec.contact}
                    </p>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        isLive
                          ? "bg-[#E62E2D]/15 text-[#E62E2D]"
                          : isDone
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {isLive ? "Live" : isDone ? "Completed" : rec.initialStatus}
                    </span>
                  </div>
                  <p className="truncate text-[11px] text-slate-500">
                    {rec.company} &middot; {rec.maskedPhone}
                  </p>
                  <p className="text-[11px] font-medium text-[#1B1464]">
                    {rec.purpose}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => startDemoCall(rec)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#E62E2D] to-[#1B1464] px-2.5 py-1.5 text-[11px] font-semibold text-white shadow-sm transition-opacity hover:opacity-95"
                >
                  <PhoneCall className="h-3 w-3" aria-hidden="true" />
                  {direction === "outbound" ? "Call Demo" : "Answer"}
                </button>
              </div>
            );
          })}
        </div>

        {/* Live Simulated Call Console */}
        <div className="flex flex-col rounded-xl border border-[#1B1464]/15 bg-gradient-to-b from-[#0D0A3B] to-[#1B1464] p-4 text-white lg:col-span-6">
          <div className="flex items-center justify-between gap-2 border-b border-white/15 pb-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold">{selected.contact}</p>
              <p className="truncate text-[11px] text-white/75">
                {selected.company} &middot; {selected.purpose}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {callState === "connected" || callState === "dialing" ? (
                <>
                  <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold">
                    {callState === "dialing" ? "Dialing..." : `${mm}:${ss}`}
                  </span>
                  <button
                    type="button"
                    onClick={endCall}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#E62E2D] text-white hover:bg-[#c4201f]"
                    aria-label="End simulated call"
                  >
                    <PhoneOff className="h-3.5 w-3.5" />
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => startDemoCall(selected)}
                  className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold hover:bg-white/25"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  {callState === "completed" ? "Replay" : "Start"}
                </button>
              )}
            </div>
          </div>

          {/* Animated Waveform Indicator */}
          <div className="mt-3 flex h-7 items-center justify-center gap-1 rounded-lg bg-white/10">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <span
                key={i}
                className={`w-1 rounded-full transition-all ${
                  callState === "connected"
                    ? "claaps-wave-bar h-4 bg-[#FF6B6A] motion-reduce:animate-none"
                    : callState === "dialing"
                      ? "h-2 animate-pulse bg-white/60 motion-reduce:animate-none"
                      : "h-1.5 bg-white/30"
                }`}
                style={{ animationDelay: `${i * 0.08}s` }}
              />
            ))}
            <span className="ml-2 text-[11px] font-medium text-white/80">
              {callState === "idle"
                ? "Click Call Demo / Answer to preview"
                : callState === "dialing"
                  ? "Connecting voice agent..."
                  : callState === "connected"
                    ? "Live AI conversation"
                    : "Call ended · Summary ready"}
            </span>
          </div>

          {/* Live Transcript */}
          <div className="mt-3 min-h-[140px] flex-1 space-y-2 overflow-y-auto pr-1 text-xs">
            {visibleLines === 0 && callState === "idle" ? (
              <p className="py-8 text-center text-white/65">
                Select any contact from the list to watch the live inbound or
                outbound call transcript and auto-summary.
              </p>
            ) : (
              selected.transcript.slice(0, visibleLines).map((turn, idx) => (
                <div
                  key={`${selected.id}-${idx}`}
                  className={`flex ${
                    turn.speaker === "ai" ? "justify-start" : "justify-end"
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-xl px-3 py-2 leading-relaxed ${
                      turn.speaker === "ai"
                        ? "rounded-bl-sm bg-white/15 text-white"
                        : "rounded-br-sm bg-[#E62E2D]/90 text-white"
                    }`}
                  >
                    <span className="mb-0.5 block text-[9px] font-bold uppercase tracking-wider text-white/75">
                      {turn.speaker === "ai" ? "CLAAPS Voice AI" : selected.contact}
                    </span>
                    {turn.text}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Auto-Generated Summary */}
          {callState === "completed" ? (
            <div className="mt-3 rounded-lg border border-emerald-400/35 bg-emerald-500/15 p-3 text-xs">
              <div className="flex items-center justify-between gap-2 font-semibold text-emerald-200">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {selected.outcome}
                </span>
                <span className="text-[10px] uppercase tracking-wider">
                  {selected.sentiment}
                </span>
              </div>
              <p className="mt-1 leading-relaxed text-white/90">
                {selected.summary}
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
