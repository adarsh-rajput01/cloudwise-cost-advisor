"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  ComposedChart,
  Line,
  Area,
  LineChart,
  ReferenceDot,
} from "recharts";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  TrendingDown,
  ShieldCheck,
  Zap,
  Server,
  Layers,
  PiggyBank,
  Clock,
} from "lucide-react";
import type { EstimationResult } from "@/lib/types";
import { formatINR, cn } from "@/lib/validation";
import { exportScenarioPdf } from "@/lib/pdf-export";

interface ResultsDashboardProps {
  result: EstimationResult;
  shareUrl?: string;
}

export function ResultsDashboard({ result, shareUrl }: ResultsDashboardProps) {
  const { recommendation, costs, elasticity, mixedPlan, breakEven, vmSizeComparison } =
    result;
  const cheapest = costs.find((c) => c.isCheapest) ?? costs[0];

  const costChartData = costs.map((c) => ({
    name: c.label
      .replace(" App Instances", "")
      .replace(" Server", "")
      .replace(" Subscription", ""),
    Compute: Math.round(c.compute),
    Storage: Math.round(c.storage),
    "Data Out": Math.round(c.transfer),
    total: Math.round(c.total),
  }));

  const breakEvenChartData = breakEven.points.filter(
    (p) => p.month === 1 || p.month % 3 === 0 || p.month === 48
  );

  return (
    <div className="space-y-6">
      {/* Recommendation Hero Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-zinc-950 via-purple-950 to-zinc-900 text-white p-6 sm:p-7 shadow-xl shadow-purple-950/15">
        {/* Ambient glow orbs */}
        <div className="pointer-events-none absolute -top-20 -right-16 h-64 w-64 rounded-full bg-orange-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-12 h-64 w-64 rounded-full bg-teal-400/20 blur-3xl" />
        <div className="pointer-events-none absolute top-1/2 left-1/2 h-44 w-44 rounded-full bg-fuchsia-500/15 blur-3xl" />

        <div className="relative flex flex-col md:flex-row md:items-start md:justify-between gap-5">
          <div className="space-y-3 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-gradient-to-r from-amber-400/20 to-rose-400/20 text-amber-200 border border-amber-300/30">
                <ShieldCheck className="h-3.5 w-3.5" />
                Recommendation · {recommendation.confidence} confidence
              </span>
              <span className="text-xs text-zinc-300 bg-white/10 px-2.5 py-1 rounded-full">
                {result.workload.name}
              </span>
            </div>

            <div className="flex flex-wrap items-baseline gap-3">
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight bg-gradient-to-r from-white via-amber-100 to-teal-200 bg-clip-text text-transparent">
                {recommendation.deploymentModel} Cloud · {recommendation.serviceModel}
              </h2>
            </div>

            <div className="space-y-2 text-sm text-zinc-200 max-w-3xl">
              {recommendation.serviceReasons.map((r, i) => (
                <p key={`sr-${i}`} className="flex items-start gap-2.5">
                  <Layers className="h-4 w-4 text-fuchsia-300 mt-0.5 shrink-0" />
                  <span>{r}</span>
                </p>
              ))}
              {recommendation.deploymentReasons.map((r, i) => (
                <p key={`dr-${i}`} className="flex items-start gap-2.5">
                  <Server className="h-4 w-4 text-teal-300 mt-0.5 shrink-0" />
                  <span>{r}</span>
                </p>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap md:flex-col items-start md:items-end gap-2 shrink-0">
            <button
              onClick={() => exportScenarioPdf(result, shareUrl)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 hover:from-amber-300 hover:to-orange-300 text-zinc-950 font-bold text-sm transition-all hover:-translate-y-0.5 shadow-md shadow-orange-500/20 cursor-pointer"
            >
              <Download className="h-4 w-4" />
              Export PDF Report
            </button>
            {shareUrl && (
              <p className="text-[11px] text-amber-200/80 font-mono truncate max-w-[240px]">
                {shareUrl}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Cheapest Monthly Option"
          value={formatINR(cheapest.total)}
          subtitle={cheapest.label}
          icon={PiggyBank}
          tone="teal"
        />
        <KpiCard
          title="Over-Provisioning Waste"
          value={`${elasticity.overProvisioningWastePct}%`}
          subtitle={`${elasticity.totalElasticInstanceHoursPerDay} vs ${elasticity.totalFixedInstanceHoursPerDay} inst-hrs/day`}
          icon={TrendingDown}
          tone="violet"
        />
        <KpiCard
          title="Saved by Elastic Scaling"
          value={`${formatINR(elasticity.moneySavedMonthly)}/mo`}
          subtitle={`${formatINR(elasticity.moneySavedDaily)}/day vs fixed peak`}
          icon={Zap}
          tone="amber"
        />
        <KpiCard
          title="SLA Breach Hours (1h delay)"
          value={`${elasticity.slaBreachCount} hr${elasticity.slaBreachCount === 1 ? "" : "s"}`}
          subtitle={
            elasticity.slaBreachCount === 0
              ? "Zero capacity shortfalls"
              : `At ${elasticity.slaBreachHours.map((h) => h.label).slice(0, 3).join(", ")}${elasticity.slaBreachCount > 3 ? "…" : ""}`
          }
          icon={elasticity.slaBreachCount > 0 ? AlertTriangle : CheckCircle2}
          tone={elasticity.slaBreachCount > 0 ? "rose" : "teal"}
        />
      </div>

      {/* Monthly Cost Comparison Chart + Mixed Plan */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 glass-card rounded-2xl p-5">
          <div className="mb-4">
            <h3 className="text-base font-bold text-zinc-900">
              Monthly Cost Breakdown (30-day month)
            </h3>
            <p className="text-xs text-zinc-500">
              <span className="font-semibold text-violet-700">Compute</span>,{" "}
              <span className="font-semibold text-teal-700">Storage (₹2/GB-mo)</span>, and{" "}
              <span className="font-semibold text-orange-600">Data Out (₹5/GB)</span> shown separately.
            </p>
          </div>
          <div className="h-[310px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={costChartData}
                margin={{ top: 8, right: 8, left: 6, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: "#52525b" }}
                  angle={-15}
                  textAnchor="end"
                  interval={0}
                  height={48}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "#52525b" }}
                  tickFormatter={(v) => `₹${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`}
                />
                <Tooltip
                  formatter={(value: unknown) => formatINR(Number(value))}
                  contentStyle={{
                    borderRadius: "14px",
                    border: "1px solid #e4e4e7",
                    fontSize: "12px",
                    boxShadow: "0 10px 25px -10px rgba(0,0,0,0.12)",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="Compute" stackId="a" fill="#7c3aed" radius={[0, 0, 0, 0]} />
                <Bar dataKey="Storage" stackId="a" fill="#0d9488" radius={[0, 0, 0, 0]} />
                <Bar dataKey="Data Out" stackId="a" fill="#f97316" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bonus: Auto-Optimised Mixed Plan Card */}
        <div className="xl:col-span-5 flex flex-col gap-4">
          <div className="interactive-card bg-gradient-to-br from-emerald-50 via-teal-50/70 to-amber-50/50 rounded-2xl border border-teal-200 p-5 flex-1 shadow-xs">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-teal-800 bg-white/90 px-2.5 py-0.5 rounded-full border border-teal-200">
                Bonus · Mixed Plan Optimiser
              </span>
              <span className="text-xs font-bold text-emerald-700">
                Auto-tuned
              </span>
            </div>
            <h3 className="text-lg font-extrabold text-zinc-900">
              {mixedPlan.reservedCount} Reserved + On-Demand Peaks
            </h3>
            <p className="text-xs text-zinc-600 mt-1">
              Optimal base/burst split on <span className="font-semibold text-zinc-900">{mixedPlan.vmName}</span>{" "}
              (peak {mixedPlan.peakInstances} instances).
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div className="bg-white/90 rounded-xl p-3 border border-teal-100 shadow-2xs">
                <p className="text-[11px] text-zinc-500">Reserved Base (720h)</p>
                <p className="font-extrabold text-teal-800 mt-0.5">
                  {formatINR(mixedPlan.reservedMonthlyCost)}
                </p>
              </div>
              <div className="bg-white/90 rounded-xl p-3 border border-amber-100 shadow-2xs">
                <p className="text-[11px] text-zinc-500">On-Demand Burst</p>
                <p className="font-extrabold text-orange-600 mt-0.5">
                  {formatINR(mixedPlan.onDemandBurstMonthlyCost)}
                </p>
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-teal-200/70 flex items-center justify-between text-xs">
              <span className="text-zinc-600">vs All On-Demand</span>
              <span className="font-bold text-emerald-700">
                {mixedPlan.savingsVsAllOnDemand >= 0 ? "Saves " : "+"}
                {formatINR(Math.abs(mixedPlan.savingsVsAllOnDemand))}/mo
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between text-xs">
              <span className="text-zinc-600">vs All Reserved</span>
              <span className="font-bold text-emerald-700">
                {mixedPlan.savingsVsAllReserved >= 0 ? "Saves " : "+"}
                {formatINR(Math.abs(mixedPlan.savingsVsAllReserved))}/mo
              </span>
            </div>
          </div>

          {/* VM Size quick comparison */}
          <div className="glass-card rounded-2xl p-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-500 mb-2.5">
              IaaS VM Size Compute Matrix
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-zinc-200 text-zinc-500 text-left">
                    <th className="py-1.5 font-semibold">Size</th>
                    <th className="py-1.5 font-semibold text-right">Peak</th>
                    <th className="py-1.5 font-semibold text-right">On-Demand</th>
                    <th className="py-1.5 font-semibold text-right">Mixed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {vmSizeComparison.map((v) => (
                    <tr
                      key={v.vmSize}
                      className={cn(
                        "transition-colors",
                        v.vmSize === result.selectedVmSize && "bg-violet-50/70"
                      )}
                    >
                      <td className="py-2 font-semibold text-zinc-800 capitalize">
                        {v.vmSize}
                        {v.vmSize === result.selectedVmSize && (
                          <span className="ml-1.5 text-[10px] text-violet-700 font-bold">
                            active
                          </span>
                        )}
                      </td>
                      <td className="py-2 text-right text-zinc-600">{v.peakInstances}</td>
                      <td className="py-2 text-right text-zinc-700">
                        {formatINR(v.onDemandCompute)}
                      </td>
                      <td className="py-2 text-right font-bold text-teal-700">
                        {formatINR(v.mixedCompute)}
                        <span className="text-[10px] font-normal text-zinc-400 ml-1">
                          ({v.mixedReservedCount}R)
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Full Cost Table */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-200/70 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-zinc-900">
              Detailed ABES Cloud Cost Comparison
            </h3>
            <p className="text-xs text-zinc-500">
              30-day billing cycle (720 hours). All costs are simulated.
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-zinc-50/90 text-zinc-600 text-xs uppercase tracking-wider">
              <tr>
                <th className="py-3 px-5 text-left font-bold">Option</th>
                <th className="py-3 px-4 text-right font-bold">Compute</th>
                <th className="py-3 px-4 text-right font-bold">Storage</th>
                <th className="py-3 px-4 text-right font-bold">Data Out</th>
                <th className="py-3 px-5 text-right font-bold">Total / Month</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {costs.map((c) => (
                <tr
                  key={c.id}
                  className={cn(
                    "transition-colors hover:bg-violet-50/40",
                    c.isCheapest && "bg-gradient-to-r from-emerald-50/80 to-teal-50/40"
                  )}
                >
                  <td className="py-3 px-5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-zinc-900">{c.label}</span>
                      {c.isCheapest && (
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-gradient-to-r from-emerald-600 to-teal-500 text-white shadow-2xs">
                          Best Value
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-zinc-500 mt-0.5">{c.subtitle}</p>
                  </td>
                  <td className="py-3 px-4 text-right font-semibold text-violet-700">
                    {formatINR(c.compute)}
                  </td>
                  <td className="py-3 px-4 text-right text-teal-700 font-medium">
                    {formatINR(c.storage)}
                  </td>
                  <td className="py-3 px-4 text-right text-orange-600 font-medium">
                    {formatINR(c.transfer)}
                  </td>
                  <td className="py-3 px-5 text-right font-extrabold text-zinc-900">
                    {formatINR(c.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Elasticity Simulator */}
      <div className="glass-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-zinc-900">
              24-Hour Elasticity Simulator ({elasticity.unitLabel})
            </h3>
            <p className="text-xs text-zinc-500">
              Effective capacity: {elasticity.effectiveCapacityPerInstance} req/s per instance
              (70% target) · Scale-up delay: 1 hour
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200/70">
              Peak: <strong>{elasticity.peakRps} req/s</strong>
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-violet-50 text-violet-700 border border-violet-200/70">
              Avg: <strong>{elasticity.avgRps} req/s</strong>
            </span>
          </div>
        </div>

        <div className="h-[320px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={elasticity.hourly}
              margin={{ top: 10, right: 16, left: 0, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#52525b" }} />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: "#52525b" }}
                label={{
                  value: "Instances",
                  angle: -90,
                  position: "insideLeft",
                  style: { fontSize: 11, fill: "#71717a" },
                }}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: "14px",
                  border: "1px solid #e4e4e7",
                  fontSize: "12px",
                  boxShadow: "0 10px 25px -10px rgba(0,0,0,0.12)",
                }}
                formatter={(value: unknown, name: unknown) => [
                  `${value} instance${Number(value) === 1 ? "" : "s"}`,
                  String(name),
                ]}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Area
                type="stepAfter"
                dataKey="neededInstances"
                name="Instances Needed"
                fill="#ddd6fe"
                stroke="#7c3aed"
                strokeWidth={2}
                fillOpacity={0.55}
              />
              <Line
                type="stepAfter"
                dataKey="servingInstances"
                name="Serving (1h Scale-Up Delay)"
                stroke="#0d9488"
                strokeWidth={2.5}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="fixedPeakInstances"
                name="Fixed Peak Provisioning"
                stroke="#f97316"
                strokeWidth={2}
                strokeDasharray="6 4"
                dot={false}
              />
              {elasticity.slaBreachHours.map((b) => (
                <ReferenceDot
                  key={b.hour}
                  x={b.label}
                  y={b.servingInstances}
                  r={5.5}
                  fill="#f43f5e"
                  stroke="#fff"
                  strokeWidth={2}
                />
              ))}
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* SLA Breach Hours list */}
        {elasticity.slaBreachCount > 0 ? (
          <div className="rounded-xl border border-rose-200 bg-gradient-to-r from-rose-50 via-orange-50/40 to-white p-4">
            <div className="flex items-center gap-2 text-rose-800 font-bold text-sm mb-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-500" />
              {elasticity.slaBreachCount} SLA Breach Hour
              {elasticity.slaBreachCount === 1 ? "" : "s"} Detected (Scale-Up Delay)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-rose-700/80 border-b border-rose-200 text-left">
                    <th className="py-1.5 pr-3 font-semibold">Hour</th>
                    <th className="py-1.5 px-3 font-semibold text-right">Traffic</th>
                    <th className="py-1.5 px-3 font-semibold text-right">Needed</th>
                    <th className="py-1.5 px-3 font-semibold text-right">Serving</th>
                    <th className="py-1.5 pl-3 font-semibold text-right">Shortfall</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rose-100">
                  {elasticity.slaBreachHours.map((b) => (
                    <tr key={b.hour} className="text-rose-950">
                      <td className="py-1.5 pr-3 font-mono font-bold flex items-center gap-1.5">
                        <Clock className="h-3 w-3 text-rose-500" />
                        {b.label}
                      </td>
                      <td className="py-1.5 px-3 text-right">{b.rps} req/s</td>
                      <td className="py-1.5 px-3 text-right">{b.neededInstances}</td>
                      <td className="py-1.5 px-3 text-right">{b.servingInstances}</td>
                      <td className="py-1.5 pl-3 text-right font-bold text-rose-600">
                        -{b.shortfallRps} req/s ({b.shortfallInstances} inst)
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 flex items-center gap-2 text-emerald-800 text-sm font-medium">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>
              No SLA breaches under the 1-hour scale-up delay for this traffic curve.
            </span>
          </div>
        )}
      </div>

      {/* Bonus: 48-Month Break-Even Chart */}
      <div className="glass-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-zinc-900">
                48-Month Break-Even Analysis
              </h3>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-gradient-to-r from-violet-100 to-amber-100 text-violet-800 border border-violet-200/70">
                Bonus
              </span>
            </div>
            <p className="text-xs text-zinc-500">
              Cumulative spend showing the month when On-Premise becomes cheaper than Cloud.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <BreakEvenBadge label="vs On-Demand IaaS" month={breakEven.breakEvenMonths.vsIaasOnDemand} accent="violet" />
          <BreakEvenBadge label="vs Reserved IaaS" month={breakEven.breakEvenMonths.vsIaasReserved} accent="amber" />
          <BreakEvenBadge label="vs Mixed IaaS" month={breakEven.breakEvenMonths.vsIaasMixed} accent="teal" />
          <BreakEvenBadge label="vs PaaS" month={breakEven.breakEvenMonths.vsPaas} accent="rose" />
        </div>

        <div className="h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={breakEvenChartData}
              margin={{ top: 10, right: 16, left: 6, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" vertical={false} />
              <XAxis
                dataKey="month"
                tick={{ fontSize: 11, fill: "#52525b" }}
                tickFormatter={(m) => `M${m}`}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "#52525b" }}
                tickFormatter={(v) =>
                  v >= 100000 ? `₹${(v / 100000).toFixed(1)}L` : `₹${Math.round(v / 1000)}k`
                }
              />
              <Tooltip
                labelFormatter={(m) => `Month ${m}`}
                formatter={(value: unknown) => formatINR(Number(value))}
                contentStyle={{
                  borderRadius: "14px",
                  border: "1px solid #e4e4e7",
                  fontSize: "12px",
                  boxShadow: "0 10px 25px -10px rgba(0,0,0,0.12)",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Line
                type="monotone"
                dataKey="onPremise"
                name="On-Premise"
                stroke="#18181b"
                strokeWidth={2.5}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="iaasOnDemand"
                name="On-Demand IaaS"
                stroke="#7c3aed"
                strokeWidth={2.2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="iaasMixed"
                name="Mixed IaaS"
                stroke="#0d9488"
                strokeWidth={2.2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="paas"
                name="PaaS"
                stroke="#f97316"
                strokeWidth={2.2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

function KpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  tone,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: "teal" | "violet" | "amber" | "rose";
}) {
  const styles = {
    teal: {
      icon: "bg-gradient-to-br from-teal-500 to-emerald-500 text-white shadow-sm shadow-teal-200",
      border: "border-t-2 border-t-teal-500",
    },
    violet: {
      icon: "bg-gradient-to-br from-violet-600 to-fuchsia-500 text-white shadow-sm shadow-violet-200",
      border: "border-t-2 border-t-violet-500",
    },
    amber: {
      icon: "bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-sm shadow-amber-200",
      border: "border-t-2 border-t-orange-400",
    },
    rose: {
      icon: "bg-gradient-to-br from-rose-500 to-pink-500 text-white shadow-sm shadow-rose-200",
      border: "border-t-2 border-t-rose-500",
    },
  }[tone];

  return (
    <div className={cn("glass-card interactive-card rounded-2xl p-4", styles.border)}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold text-zinc-500">{title}</p>
        <div className={cn("h-9 w-9 rounded-xl flex items-center justify-center shrink-0", styles.icon)}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className="text-2xl font-extrabold text-zinc-900 mt-2 tracking-tight">{value}</p>
      <p className="text-xs text-zinc-500 mt-1 truncate">{subtitle}</p>
    </div>
  );
}

function BreakEvenBadge({
  label,
  month,
  accent,
}: {
  label: string;
  month: number | null;
  accent: "violet" | "amber" | "teal" | "rose";
}) {
  const palette = {
    violet: "bg-violet-50/80 border-violet-200/80 text-violet-900",
    amber: "bg-amber-50/80 border-amber-200/80 text-amber-900",
    teal: "bg-teal-50/80 border-teal-200/80 text-teal-900",
    rose: "bg-rose-50/80 border-rose-200/80 text-rose-900",
  }[accent];

  return (
    <div className={cn("rounded-xl border px-3 py-2.5", palette)}>
      <p className="text-[11px] opacity-75 font-medium">{label}</p>
      <p className="text-sm font-extrabold mt-0.5">
        {month ? `Month ${month}` : "> 48 months"}
      </p>
    </div>
  );
}
