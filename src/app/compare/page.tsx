"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { GitCompareArrows, Loader2 } from "lucide-react";
import type { SavedScenario } from "@/lib/types";
import { formatINR, cn } from "@/lib/validation";

function CompareInner() {
  const params = useSearchParams();
  const [scenarios, setScenarios] = useState<SavedScenario[]>([]);
  const [loading, setLoading] = useState(true);
  const [idA, setIdA] = useState("");
  const [idB, setIdB] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/scenarios");
        const data = await res.json();
        const list: SavedScenario[] = data.scenarios || [];
        setScenarios(list);
        const paramA = params.get("a");
        const paramB = params.get("b");
        if (list.length > 0) {
          setIdA(paramA && list.some((s) => s.id === paramA) ? paramA : list[0].id);
        }
        if (list.length > 1) {
          const fallbackB = list.find((s) => s.id !== (paramA || list[0].id))?.id ?? list[1].id;
          setIdB(paramB && list.some((s) => s.id === paramB) ? paramB : fallbackB);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [params]);

  const a = scenarios.find((s) => s.id === idA);
  const b = scenarios.find((s) => s.id === idB);

  const chartData =
    a && b
      ? a.estimation.costs.map((costA) => {
          const costB = b.estimation.costs.find((c) => c.id === costA.id);
          return {
            option: costA.label
              .replace(" App Instances", "")
              .replace(" Subscription", "")
              .replace(" Server", ""),
            [a.name]: Math.round(costA.total),
            [b.name]: Math.round(costB?.total ?? 0),
          };
        })
      : [];

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-12 flex items-center justify-center gap-2 text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
        Loading scenarios for comparison…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 flex items-center gap-2.5">
          <GitCompareArrows className="h-7 w-7 text-indigo-600" />
          Side-by-Side Scenario Comparison
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Compare recommendations, monthly costs, elasticity waste, and SLA breaches across any two saved scenarios.
        </p>
      </div>

      {scenarios.length < 2 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-600">
          Save at least two scenarios to compare them side by side.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-indigo-600 mb-1.5">
                Scenario A
              </label>
              <select
                value={idA}
                onChange={(e) => setIdA(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-medium bg-white"
              >
                {scenarios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.id})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-emerald-600 mb-1.5">
                Scenario B
              </label>
              <select
                value={idB}
                onChange={(e) => setIdB(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-medium bg-white"
              >
                {scenarios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.id})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {a && b && (
            <>
              {/* Cost Comparison Chart */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
                <h2 className="text-base font-semibold text-slate-900 mb-4">
                  Total Monthly Cost Comparison (₹/month)
                </h2>
                <div className="h-[310px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 8, right: 16, left: 6, bottom: 16 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="option" tick={{ fontSize: 11, fill: "#475569" }} />
                      <YAxis
                        tick={{ fontSize: 11, fill: "#475569" }}
                        tickFormatter={(v) => `₹${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`}
                      />
                      <Tooltip
                        formatter={(value: unknown) => formatINR(Number(value))}
                        contentStyle={{ borderRadius: "12px", border: "1px solid #e2e8f0", fontSize: "12px" }}
                      />
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                      <Bar dataKey={a.name} fill="#4f46e5" radius={[6, 6, 0, 0]} />
                      <Bar dataKey={b.name} fill="#10b981" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Metric Comparison Matrix */}
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-600">
                    <tr>
                      <th className="py-3 px-5 text-left font-semibold">Metric</th>
                      <th className="py-3 px-4 text-right font-semibold text-indigo-700">{a.name}</th>
                      <th className="py-3 px-4 text-right font-semibold text-emerald-700">{b.name}</th>
                      <th className="py-3 px-5 text-right font-semibold">Difference (B − A)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <CompareTextRow
                      label="Recommended Model"
                      valA={`${a.estimation.recommendation.deploymentModel} ${a.estimation.recommendation.serviceModel}`}
                      valB={`${b.estimation.recommendation.deploymentModel} ${b.estimation.recommendation.serviceModel}`}
                    />
                    <CompareNumRow
                      label="Active Users"
                      valA={a.workload.users}
                      valB={b.workload.users}
                      format={(n) => n.toLocaleString("en-IN")}
                    />
                    <CompareNumRow
                      label="Peak Traffic (req/s)"
                      valA={a.estimation.elasticity.peakRps}
                      valB={b.estimation.elasticity.peakRps}
                      format={(n) => `${n} req/s`}
                    />
                    <CompareNumRow
                      label="Storage (GB)"
                      valA={a.workload.storageGb}
                      valB={b.workload.storageGb}
                      format={(n) => `${n} GB`}
                    />
                    <CompareNumRow
                      label="Data Out (GB)"
                      valA={a.workload.dataOutGb}
                      valB={b.workload.dataOutGb}
                      format={(n) => `${n} GB`}
                    />
                    <CompareNumRow
                      label="Cheapest Monthly Cost"
                      valA={
                        (a.estimation.costs.find((c) => c.isCheapest) ?? a.estimation.costs[0]).total
                      }
                      valB={
                        (b.estimation.costs.find((c) => c.isCheapest) ?? b.estimation.costs[0]).total
                      }
                      format={(n) => formatINR(n)}
                      lowerIsBetter
                    />
                    <CompareNumRow
                      label="Over-Provisioning Waste (%)"
                      valA={a.estimation.elasticity.overProvisioningWastePct}
                      valB={b.estimation.elasticity.overProvisioningWastePct}
                      format={(n) => `${n.toFixed(1)}%`}
                      lowerIsBetter
                    />
                    <CompareNumRow
                      label="Money Saved by Scaling / mo"
                      valA={a.estimation.elasticity.moneySavedMonthly}
                      valB={b.estimation.elasticity.moneySavedMonthly}
                      format={(n) => formatINR(n)}
                    />
                    <CompareNumRow
                      label="SLA Breach Hours"
                      valA={a.estimation.elasticity.slaBreachCount}
                      valB={b.estimation.elasticity.slaBreachCount}
                      format={(n) => `${n} hr`}
                      lowerIsBetter
                    />
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

function CompareTextRow({
  label,
  valA,
  valB,
}: {
  label: string;
  valA: string;
  valB: string;
}) {
  return (
    <tr>
      <td className="py-3 px-5 font-medium text-slate-700">{label}</td>
      <td className="py-3 px-4 text-right font-semibold text-indigo-800">{valA}</td>
      <td className="py-3 px-4 text-right font-semibold text-emerald-800">{valB}</td>
      <td className="py-3 px-5 text-right text-xs text-slate-400">
        {valA === valB ? "Same" : "Different"}
      </td>
    </tr>
  );
}

function CompareNumRow({
  label,
  valA,
  valB,
  format,
  lowerIsBetter = false,
}: {
  label: string;
  valA: number;
  valB: number;
  format: (n: number) => string;
  lowerIsBetter?: boolean;
}) {
  const diff = valB - valA;
  const goodDiff = lowerIsBetter ? diff < 0 : diff > 0;
  return (
    <tr>
      <td className="py-3 px-5 font-medium text-slate-700">{label}</td>
      <td className="py-3 px-4 text-right text-slate-900 font-medium">{format(valA)}</td>
      <td className="py-3 px-4 text-right text-slate-900 font-medium">{format(valB)}</td>
      <td
        className={cn(
          "py-3 px-5 text-right text-xs font-semibold",
          diff === 0 ? "text-slate-400" : goodDiff ? "text-emerald-600" : "text-rose-600"
        )}
      >
        {diff === 0 ? "—" : `${diff > 0 ? "+" : "-"}${format(Math.abs(diff))}`}
      </td>
    </tr>
  );
}

export default function ComparePage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 flex items-center justify-center text-slate-500">
          Loading comparison…
        </div>
      }
    >
      <CompareInner />
    </Suspense>
  );
}
