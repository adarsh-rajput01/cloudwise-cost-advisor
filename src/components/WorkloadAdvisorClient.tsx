"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  BookmarkPlus,
  Check,
  Copy,
  ExternalLink,
  Loader2,
  Sparkles,
  Wand2,
  SlidersHorizontal,
} from "lucide-react";
import { estimateWorkload } from "@/lib/calculator";
import { DEFAULT_WORKLOAD, WORKLOAD_TEMPLATES } from "@/lib/templates";
import type { WorkloadInput } from "@/lib/types";
import type { VmSizeId } from "@/lib/config";
import { cn } from "@/lib/validation";
import { ResultsDashboard } from "./ResultsDashboard";

function trafficBarColor(pct: number): string {
  if (pct >= 80) return "from-rose-500 to-orange-400";
  if (pct >= 55) return "from-amber-500 to-orange-400";
  if (pct >= 30) return "from-violet-500 to-fuchsia-400";
  return "from-teal-500 to-emerald-400";
}

export function WorkloadAdvisorClient() {
  const [workload, setWorkload] = useState<WorkloadInput>(DEFAULT_WORKLOAD);
  const [activeTemplate, setActiveTemplate] = useState<string>("food-delivery");
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiNotes, setAiNotes] = useState<string[] | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const [saveLoading, setSaveLoading] = useState(false);
  const [savedUrl, setSavedUrl] = useState<string | null>(null);
  const [savedError, setSavedError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const result = useMemo(() => estimateWorkload(workload), [workload]);
  const maxCurve = Math.max(...workload.trafficCurve, 1);

  const updateHour = (idx: number, val: string) => {
    const num = Math.max(0, Number(val) || 0);
    setActiveTemplate("");
    setWorkload((prev) => {
      const next = [...prev.trafficCurve];
      next[idx] = num;
      return { ...prev, trafficCurve: next };
    });
  };

  const applyTemplate = (tplId: string) => {
    const found = WORKLOAD_TEMPLATES.find((t) => t.id === tplId);
    if (found) {
      setActiveTemplate(tplId);
      setWorkload({
        ...found.workload,
        trafficCurve: [...found.workload.trafficCurve],
      });
      setSavedUrl(null);
      setAiNotes(null);
    }
  };

  const handleAiParse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim()) return;
    setAiLoading(true);
    setAiError(null);
    setAiNotes(null);
    try {
      const res = await fetch("/api/parse-workload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: aiPrompt }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error || "Could not parse description.");
      } else {
        setActiveTemplate("");
        setWorkload(data.workload);
        setAiNotes(data.notes || []);
        setSavedUrl(null);
      }
    } catch {
      setAiError("Network error while parsing workload.");
    } finally {
      setAiLoading(false);
    }
  };

  const handleSave = async () => {
    setSaveLoading(true);
    setSavedError(null);
    setCopied(false);
    try {
      const res = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(workload),
      });
      const data = await res.json();
      if (!res.ok) {
        setSavedError(data.error || "Failed to save scenario.");
      } else {
        const origin =
          typeof window !== "undefined" ? window.location.origin : "";
        setSavedUrl(`${origin}${data.url}`);
      }
    } catch {
      setSavedError("Network error while saving scenario.");
    } finally {
      setSaveLoading(false);
    }
  };

  const copyShareUrl = async () => {
    if (!savedUrl) return;
    await navigator.clipboard.writeText(savedUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-8">
      {/* Page Hero */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-800 bg-gradient-to-r from-violet-100 via-fuchsia-50 to-amber-100 border border-violet-200/70 px-3 py-1 rounded-full mb-3 shadow-xs">
            <Sparkles className="h-3.5 w-3.5 text-orange-500" />
            ABES Cloud Economics &amp; Elasticity Engine
          </span>
          <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight leading-tight gradient-text">
            Decide the right cloud model &amp; cost.
          </h1>
          <p className="text-zinc-600 text-sm sm:text-base mt-2 max-w-2xl leading-relaxed">
            Model your startup workload, compare IaaS, PaaS, SaaS, Mixed, and On-Premise
            costs, and simulate 24-hour auto-scaling with real scale-up delay metrics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={handleSave}
            disabled={saveLoading}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-teal-600 via-emerald-600 to-teal-500 hover:from-teal-500 hover:to-emerald-500 disabled:opacity-60 text-white text-sm font-semibold shadow-md shadow-emerald-200/80 hover:shadow-lg hover:-translate-y-0.5 transition-all cursor-pointer"
          >
            {saveLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <BookmarkPlus className="h-4 w-4" />
            )}
            Save &amp; Share Scenario
          </button>
        </div>
      </div>

      {/* Saved URL Toast Banner */}
      {savedUrl && (
        <div className="rounded-2xl border border-emerald-300/80 bg-gradient-to-r from-emerald-50 via-teal-50 to-white p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
          <div className="text-sm text-emerald-950 flex items-center gap-2 min-w-0">
            <Check className="h-4 w-4 text-emerald-600 shrink-0" />
            <span className="font-semibold shrink-0">Scenario saved!</span>
            <span className="font-mono text-xs bg-white px-2.5 py-1 rounded-lg border border-emerald-200 truncate">
              {savedUrl}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={copyShareUrl}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-emerald-200 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied!" : "Copy Link"}
            </button>
            <Link
              href={savedUrl.replace(/^https?:\/\/[^/]+/, "")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition-colors"
            >
              Open
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}
      {savedError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {savedError}
        </div>
      )}

      {/* AI Plain-English Workload Parser (Bonus) */}
      <div className="p-[1.5px] rounded-2xl bg-gradient-to-r from-violet-400 via-rose-400 to-amber-400 shadow-sm">
        <div className="rounded-[14.5px] bg-white/95 backdrop-blur-md p-4 sm:p-5">
          <form onSubmit={handleAiParse} className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-violet-500 to-orange-400 flex items-center justify-center text-white shadow-xs">
                <Wand2 className="h-3.5 w-3.5" />
              </div>
              <span className="text-sm font-bold text-zinc-900">
                Describe your workload in plain English
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-100 to-rose-100 text-rose-700 border border-rose-200/60">
                AI Bonus
              </span>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder='e.g. "College ERP for 1200 students, peak 350 req/s, 500 GB storage, 180 GB data out, data must stay on campus"'
                className="flex-1 rounded-xl border border-zinc-300 bg-zinc-50/70 px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-violet-500/25 focus:border-violet-500 transition-all"
              />
              <button
                type="submit"
                disabled={aiLoading || !aiPrompt.trim()}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-zinc-900 via-violet-900 to-zinc-900 hover:from-violet-700 hover:to-rose-600 disabled:opacity-50 text-white text-sm font-semibold shadow-sm transition-all cursor-pointer shrink-0"
              >
                {aiLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Wand2 className="h-4 w-4" />
                )}
                Auto-Fill Form
              </button>
            </div>
            {aiError && <p className="text-xs text-rose-600 font-medium">{aiError}</p>}
            {aiNotes && (
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {aiNotes.map((n, i) => (
                  <span
                    key={i}
                    className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-violet-50 border border-violet-200 text-violet-800"
                  >
                    ✓ {n}
                  </span>
                ))}
              </div>
            )}
          </form>
        </div>
      </div>

      {/* Workload Form */}
      <section className="glass-card rounded-2xl p-5 sm:p-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-200/70 pb-4">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-teal-500 to-emerald-500 flex items-center justify-center text-white">
              <SlidersHorizontal className="h-3.5 w-3.5" />
            </div>
            <h2 className="text-base font-bold text-zinc-900">
              1. Configure Workload Parameters
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-zinc-500 mr-1 font-medium">Templates:</span>
            {WORKLOAD_TEMPLATES.map((tpl) => {
              const isSelected = activeTemplate === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => applyTemplate(tpl.id)}
                  className={cn(
                    "px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer border",
                    isSelected
                      ? "bg-gradient-to-r from-violet-600 to-fuchsia-500 text-white border-transparent shadow-sm shadow-violet-200"
                      : "border-zinc-200 bg-white hover:bg-amber-50 hover:border-amber-300 hover:text-amber-800 text-zinc-700"
                  )}
                >
                  {tpl.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Inputs grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="lg:col-span-2">
            <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
              Scenario Name
            </label>
            <input
              type="text"
              value={workload.name ?? ""}
              onChange={(e) => setWorkload((p) => ({ ...p, name: e.target.value }))}
              placeholder="My Startup Workload"
              className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/25 focus:border-violet-500 transition-all"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
              Active Users
            </label>
            <input
              type="number"
              min={0}
              value={workload.users}
              onChange={(e) =>
                setWorkload((p) => ({
                  ...p,
                  users: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-500 transition-all"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
              Storage (GB)
            </label>
            <input
              type="number"
              min={0}
              value={workload.storageGb}
              onChange={(e) =>
                setWorkload((p) => ({
                  ...p,
                  storageGb: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/25 focus:border-amber-500 transition-all"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
              Data Transfer Out (GB)
            </label>
            <input
              type="number"
              min={0}
              value={workload.dataOutGb}
              onChange={(e) =>
                setWorkload((p) => ({
                  ...p,
                  dataOutGb: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/25 focus:border-rose-500 transition-all"
            />
          </div>
        </div>

        {/* Constraints & VM Size row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <ToggleCard
            title="OS-level control needed"
            description="Custom kernel, SSH root access, or OS-level packages (forces IaaS)."
            checked={workload.osControlNeeded}
            accent="violet"
            onChange={(checked) =>
              setWorkload((p) => ({ ...p, osControlNeeded: checked }))
            }
          />
          <ToggleCard
            title="Data must stay on campus"
            description="Strict residency / compliance rule (steers to Private or Hybrid)."
            checked={workload.dataMustStayOnCampus}
            accent="teal"
            onChange={(checked) =>
              setWorkload((p) => ({ ...p, dataMustStayOnCampus: checked }))
            }
          />
          <div className="rounded-xl border border-zinc-200 bg-gradient-to-br from-amber-50/60 to-white p-3.5">
            <label className="block text-xs font-bold text-zinc-800 mb-1.5">
              IaaS VM Size Selector
            </label>
            <select
              value={workload.preferredVmSize ?? "auto"}
              onChange={(e) => {
                const v = e.target.value;
                setWorkload((p) => ({
                  ...p,
                  preferredVmSize: v === "auto" ? undefined : (v as VmSizeId),
                }));
              }}
              className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-sm text-zinc-800 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
            >
              <option value="auto">Auto (lowest cost VM size)</option>
              <option value="small">Small — 2 vCPU, 4 GB (₹4/hr, 100 req/s)</option>
              <option value="medium">Medium — 4 vCPU, 8 GB (₹8/hr, 200 req/s)</option>
              <option value="large">Large — 8 vCPU, 16 GB (₹16/hr, 400 req/s)</option>
            </select>
          </div>
        </div>

        {/* 24-Hour Traffic Curve Editor */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <label className="text-xs font-bold text-zinc-800">
                24-Hour Traffic Curve (requests / second)
              </label>
              <p className="text-[11px] text-zinc-500">
                Heat-colored load bars:{" "}
                <span className="text-teal-600 font-semibold">Low</span> ·{" "}
                <span className="text-violet-600 font-semibold">Medium</span> ·{" "}
                <span className="text-amber-600 font-semibold">High</span> ·{" "}
                <span className="text-rose-600 font-semibold">Peak Spike</span>
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() =>
                  setWorkload((p) => ({
                    ...p,
                    trafficCurve: p.trafficCurve.map((v) => Math.max(1, Math.round(v * 1.25))),
                  }))
                }
                className="px-2.5 py-1 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold transition-colors cursor-pointer"
              >
                +25% spike
              </button>
              <button
                type="button"
                onClick={() =>
                  setWorkload((p) => ({
                    ...p,
                    trafficCurve: p.trafficCurve.map((v) => Math.max(1, Math.round(v * 0.8))),
                  }))
                }
                className="px-2.5 py-1 rounded-lg border border-teal-200 bg-teal-50 hover:bg-teal-100 text-teal-700 font-semibold transition-colors cursor-pointer"
              >
                -20% scale
              </button>
            </div>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-12 gap-2">
            {workload.trafficCurve.map((val, hour) => {
              const pct = Math.min(100, Math.round((val / maxCurve) * 100));
              return (
                <div
                  key={hour}
                  className="rounded-xl border border-zinc-200/90 bg-white p-1.5 flex flex-col gap-1 hover:border-violet-300 hover:shadow-sm hover:-translate-y-0.5 transition-all"
                >
                  <div className="h-9 flex items-end bg-zinc-50 rounded-lg px-0.5 border border-zinc-100 overflow-hidden">
                    <div
                      className={cn(
                        "w-full rounded-t-sm bg-gradient-to-t transition-all duration-200",
                        trafficBarColor(pct)
                      )}
                      style={{ height: `${Math.max(6, pct)}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-mono text-zinc-500 text-center">
                    {String(hour).padStart(2, "0")}h
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={val}
                    aria-label={`Traffic at hour ${hour}`}
                    onChange={(e) => updateHour(hour, e.target.value)}
                    className="w-full rounded-md border border-zinc-200 bg-zinc-50/60 px-1 py-0.5 text-xs text-center font-semibold text-zinc-800 focus:bg-white focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-300"
                  />
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Live Results Dashboard */}
      <ResultsDashboard result={result} shareUrl={savedUrl ?? undefined} />
    </div>
  );
}

function ToggleCard({
  title,
  description,
  checked,
  accent,
  onChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  accent: "violet" | "teal";
  onChange: (checked: boolean) => void;
}) {
  const activeStyles =
    accent === "violet"
      ? "border-violet-400 bg-gradient-to-br from-violet-50 via-fuchsia-50/50 to-white ring-1 ring-violet-200"
      : "border-teal-400 bg-gradient-to-br from-teal-50 via-emerald-50/50 to-white ring-1 ring-teal-200";
  const pillColor =
    accent === "violet"
      ? "bg-gradient-to-r from-violet-600 to-fuchsia-500"
      : "bg-gradient-to-r from-teal-600 to-emerald-500";

  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={cn(
        "text-left rounded-xl border p-3.5 transition-all cursor-pointer flex items-start justify-between gap-3 hover:-translate-y-0.5 hover:shadow-sm",
        checked
          ? activeStyles
          : "border-zinc-200 bg-white/80 hover:bg-zinc-50"
      )}
    >
      <div>
        <p className="text-xs font-bold text-zinc-900">{title}</p>
        <p className="text-[11px] text-zinc-500 mt-0.5 leading-snug">{description}</p>
      </div>
      <div
        className={cn(
          "w-9 h-5 rounded-full relative transition-all shrink-0 mt-0.5",
          checked ? pillColor : "bg-zinc-300"
        )}
      >
        <div
          className={cn(
            "w-4 h-4 rounded-full bg-white shadow-xs absolute top-0.5 transition-transform",
            checked ? "translate-x-4.5" : "translate-x-0.5"
          )}
        />
      </div>
    </button>
  );
}
