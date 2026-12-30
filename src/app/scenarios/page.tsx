"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Trash2,
  ExternalLink,
  GitCompareArrows,
  Loader2,
  Database,
  Plus,
} from "lucide-react";
import type { SavedScenario } from "@/lib/types";
import { formatINR } from "@/lib/validation";

export default function ScenariosPage() {
  const [scenarios, setScenarios] = useState<SavedScenario[]>([]);
  const [backend, setBackend] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/scenarios");
      const data = await res.json();
      setScenarios(data.scenarios || []);
      setBackend(data.storageBackend || "local-file");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/scenarios/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setScenarios((prev) => prev.filter((s) => s.id !== id));
      }
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Saved Scenarios
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Each scenario gets its own shareable URL like{" "}
            <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">
              /scenario/&#123;id&#125;
            </code>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
            <Database className="h-3.5 w-3.5 text-indigo-600" />
            {backend === "postgres" ? "PostgreSQL (Cloud DB)" : "Local JSON Store"}
          </span>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium"
          >
            <Plus className="h-4 w-4" />
            New Scenario
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 flex items-center justify-center text-slate-500 gap-2">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
          Loading saved scenarios…
        </div>
      ) : scenarios.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
          <p className="text-slate-700 font-medium">No saved scenarios yet.</p>
          <p className="text-sm text-slate-500">
            Create a workload on the Advisor page and click &ldquo;Save &amp; Share Scenario&rdquo;.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium"
          >
            Go to Advisor
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {scenarios.map((s) => {
            const cheapest = s.estimation.costs.find((c) => c.isCheapest) ?? s.estimation.costs[0];
            return (
              <div
                key={s.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-indigo-300 transition-colors flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-semibold text-slate-900 text-base leading-snug">
                      {s.name}
                    </h2>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 shrink-0">
                      {s.estimation.recommendation.deploymentModel}{" "}
                      {s.estimation.recommendation.serviceModel}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 font-mono">
                    /scenario/{s.id}
                  </p>
                  <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                    <div className="rounded-lg bg-slate-50 p-2.5">
                      <span className="text-slate-500 block">Lowest Cost</span>
                      <span className="font-bold text-slate-900 text-sm">
                        {formatINR(cheapest.total)}/mo
                      </span>
                    </div>
                    <div className="rounded-lg bg-slate-50 p-2.5">
                      <span className="text-slate-500 block">Peak / Users</span>
                      <span className="font-bold text-slate-900 text-sm">
                        {s.estimation.elasticity.peakRps} rps · {s.workload.users}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">
                      Waste: {s.estimation.elasticity.overProvisioningWastePct}%
                    </span>
                    <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700">
                      SLA breaches: {s.estimation.elasticity.slaBreachCount}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100 gap-2">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/scenario/${s.id}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                    >
                      Open
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                    <Link
                      href={`/compare?a=${encodeURIComponent(s.id)}`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
                    >
                      <GitCompareArrows className="h-3.5 w-3.5" />
                      Compare
                    </Link>
                  </div>
                  <button
                    onClick={() => handleDelete(s.id)}
                    disabled={deletingId === s.id}
                    aria-label={`Delete ${s.name}`}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                  >
                    {deletingId === s.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
