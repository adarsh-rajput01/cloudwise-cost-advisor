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

export function WorkloadAdvisorClient() {
  const [workload, setWorkload] = useState<WorkloadInput>(DEFAULT_WORKLOAD);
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
    setWorkload((prev) => {
      const next = [...prev.trafficCurve];
      next[idx] = num;
      return { ...prev, trafficCurve: next };
    });
  };

  const applyTemplate = (tplId: string) => {
    const found = WORKLOAD_TEMPLATES.find((t) => t.id === tplId);
    if (found) {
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
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-100 px-2.5 py-1 rounded-full mb-2">
            <Sparkles className="h-3.5 w-3.5" />
            ABES Cloud Economics &amp; Elasticity Engine
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            Decide the right cloud model &amp; cost.
          </h1>
          <p className="text-slate-600 text-sm sm:text-base mt-1.5 max-w-2xl">
            Model your startup workload, compare IaaS, PaaS, SaaS, Mixed, and On-Premise
            costs, and simulate 24-hour auto-scaling with real scale-up delay metrics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={handleSave}
            disabled={saveLoading}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-semibold shadow-sm shadow-indigo-200 transition-colors cursor-pointer"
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
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-sm text-emerald-900 flex items-center gap-2 min-w-0">
            <Check className="h-4 w-4 text-emerald-600 shrink-0" />
            <span className="font-medium shrink-0">Scenario saved!</span>
            <span className="font-mono text-xs bg-white px-2 py-1 rounded border border-emerald-200 truncate">
              {savedUrl}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={copyShareUrl}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-emerald-200 text-xs font-medium text-emerald-800 hover:bg-emerald-100 cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy Link"}
            </button>
            <Link
              href={savedUrl.replace(/^https?:\/\/[^/]+/, "")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700"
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
      <div className="rounded-2xl bg-gradient-to-r from-indigo-50 via-white to-sky-50 border border-indigo-100 p-4 sm:p-5">
        <form onSubmit={handleAiParse} className="space-y-2.5">
          <div className="flex items-center gap-2">
            <Wand2 className="h-4 w-4 text-indigo-600" />
            <span className="text-sm font-semibold text-slate-900">
              Describe your workload in plain English
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
              Bonus
            </span>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder='e.g. "College ERP for 1200 students, peak 350 req/s, 500 GB storage, 180 GB data out, data must stay on campus"'
              className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
            <button
              type="submit"
              disabled={aiLoading || !aiPrompt.trim()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-sm font-medium cursor-pointer shrink-0"
            >
              {aiLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Wand2 className="h-4 w-4" />
              )}
              Auto-Fill Form
            </button>
          </div>
          {aiError && <p className="text-xs text-rose-600">{aiError}</p>}
          {aiNotes && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {aiNotes.map((n, i) => (
                <span
                  key={i}
                  className="text-[11px] px-2 py-0.5 rounded-full bg-white border border-indigo-200 text-indigo-700"
                >
                  ✓ {n}
                </span>
              ))}
            </div>
          )}
        </form>
      </div>

      {/* Workload Form */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-indigo-600" />
            <h2 className="text-base font-semibold text-slate-900">
              1. Configure Workload Parameters
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-slate-500 mr-1">Templates:</span>
            {WORKLOAD_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => applyTemplate(tpl.id)}
                className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-700 text-xs font-medium text-slate-700 transition-colors cursor-pointer"
              >
                {tpl.name}
              </button>
            ))}
          </div>
        </div>

        {/* Inputs grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Scenario Name
            </label>
            <input
              type="text"
              value={workload.name ?? ""}
              onChange={(e) => setWorkload((p) => ({ ...p, name: e.target.value }))}
              placeholder="My Startup Workload"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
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
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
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
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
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
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Constraints & VM Size row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <ToggleCard
            title="OS-level control needed"
            description="Custom kernel, SSH root access, or OS-level packages (forces IaaS)."
            checked={workload.osControlNeeded}
            onChange={(checked) =>
              setWorkload((p) => ({ ...p, osControlNeeded: checked }))
            }
          />
          <ToggleCard
            title="Data must stay on campus"
            description="Strict residency / compliance rule (steers to Private or Hybrid)."
            checked={workload.dataMustStayOnCampus}
            onChange={(checked) =>
              setWorkload((p) => ({ ...p, dataMustStayOnCampus: checked }))
            }
          />
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <label className="block text-xs font-semibold text-slate-800 mb-1">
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
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            >
              <option value="auto">Auto (lowest cost VM size)</option>
              <option value="small">Small — 2 vCPU, 4 GB (₹4/hr, 100 req/s)</option>
              <option value="medium">Medium — 4 vCPU, 8 GB (₹8/hr, 200 req/s)</option>
              <option value="large">Large — 8 vCPU, 16 GB (₹16/hr, 400 req/s)</option>
            </select>
          </div>
        </div>

        {/* 24-Hour Traffic Curve Editor */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <label className="text-xs font-semibold text-slate-800">
                24-Hour Traffic Curve (requests / second)
              </label>
              <p className="text-[11px] text-slate-500">
                Edit any hour (00:00 – 23:00). Visual bars preview your daily load shape.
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
                className="px-2 py-1 rounded-md border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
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
                className="px-2 py-1 rounded-md border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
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
                  className="rounded-lg border border-slate-200 bg-slate-50/70 p-1.5 flex flex-col gap-1"
                >
                  <div className="h-7 flex items-end bg-white rounded px-0.5 border border-slate-100">
                    <div
                      className="w-full bg-indigo-500/80 rounded-t-xs transition-all duration-150"
                      style={{ height: `${Math.max(4, pct)}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-mono text-slate-500 text-center">
                    {String(hour).padStart(2, "0")}h
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={val}
                    aria-label={`Traffic at hour ${hour}`}
                    onChange={(e) => updateHour(hour, e.target.value)}
                    className="w-full rounded border border-slate-200 bg-white px-1 py-0.5 text-xs text-center font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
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
  onChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={cn(
        "text-left rounded-xl border p-3.5 transition-all cursor-pointer flex items-start justify-between gap-3",
        checked
          ? "border-indigo-400 bg-indigo-50/70 ring-1 ring-indigo-200"
          : "border-slate-200 bg-slate-50/70 hover:bg-slate-100/70"
      )}
    >
      <div>
        <p className="text-xs font-semibold text-slate-900">{title}</p>
        <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{description}</p>
      </div>
      <div
        className={cn(
          "w-9 h-5 rounded-full relative transition-colors shrink-0 mt-0.5",
          checked ? "bg-indigo-600" : "bg-slate-300"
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
