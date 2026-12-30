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
    name: c.label.replace(" App Instances", "").replace(" Server", "").replace(" Subscription", ""),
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
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white p-6 shadow-lg shadow-slate-200/70">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
          <div className="space-y-2.5 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-indigo-500/25 text-indigo-200 border border-indigo-400/30">
                <ShieldCheck className="h-3.5 w-3.5" />
                Recommendation ({recommendation.confidence} confidence)
              </span>
              <span className="text-xs text-slate-300">
                {result.workload.name}
              </span>
            </div>

            <div className="flex flex-wrap items-baseline gap-3">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                {recommendation.deploymentModel} Cloud · {recommendation.serviceModel}
              </h2>
            </div>

            <div className="space-y-1.5 text-sm text-slate-200 max-w-3xl">
              {recommendation.serviceReasons.map((r, i) => (
                <p key={`sr-${i}`} className="flex items-start gap-2">
                  <Layers className="h-4 w-4 text-indigo-300 mt-0.5 shrink-0" />
                  <span>{r}</span>
                </p>
              ))}
              {recommendation.deploymentReasons.map((r, i) => (
                <p key={`dr-${i}`} className="flex items-start gap-2">
                  <Server className="h-4 w-4 text-emerald-300 mt-0.5 shrink-0" />
                  <span>{r}</span>
                </p>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap md:flex-col items-start md:items-end gap-2 shrink-0">
            <button
              onClick={() => exportScenarioPdf(result, shareUrl)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-slate-900 hover:bg-indigo-50 font-medium text-sm transition-colors cursor-pointer shadow-sm"
            >
              <Download className="h-4 w-4" />
              Export PDF Report
            </button>
            {shareUrl && (
              <p className="text-[11px] text-indigo-200/80 font-mono truncate max-w-[240px]">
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
          tone="emerald"
        />
        <KpiCard
          title="Over-Provisioning Waste"
          value={`${elasticity.overProvisioningWastePct}%`}
          subtitle={`${elasticity.totalElasticInstanceHoursPerDay} vs ${elasticity.totalFixedInstanceHoursPerDay} inst-hrs/day`}
          icon={TrendingDown}
          tone="indigo"
        />
        <KpiCard
          title="Saved by Elastic Scaling"
          value={`${formatINR(elasticity.moneySavedMonthly)}/mo`}
          subtitle={`${formatINR(elasticity.moneySavedDaily)}/day vs fixed peak`}
          icon={Zap}
          tone="blue"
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
          tone={elasticity.slaBreachCount > 0 ? "rose" : "emerald"}
        />
      </div>

      {/* Monthly Cost Comparison Chart + Table */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-900">
              Monthly Cost Breakdown (30-day month)
            </h3>
            <p className="text-xs text-slate-500">
              Compute, storage (₹2/GB-mo), and data transfer out (₹5/GB) shown separately.
            </p>
          </div>
          <div className="h-[310px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={costChartData}
                margin={{ top: 8, right: 8, left: 6, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: "#475569" }}
                  angle={-15}
                  textAnchor="end"
                  interval={0}
                  height={48}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "#475569" }}
                  tickFormatter={(v) => `₹${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`}
                />
                <Tooltip
                  formatter={(value: unknown) => formatINR(Number(value))}
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #e2e8f0",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="Compute" stackId="a" fill="#4f46e5" radius={[0, 0, 0, 0]} />
                <Bar dataKey="Storage" stackId="a" fill="#0ea5e9" radius={[0, 0, 0, 0]} />
                <Bar dataKey="Data Out" stackId="a" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bonus: Auto-Optimised Mixed Plan Card */}
        <div className="xl:col-span-5 flex flex-col gap-4">
          <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-2xl border border-emerald-200 p-5 flex-1">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-white/80 px-2.5 py-0.5 rounded-full border border-emerald-200">
                Bonus · Mixed Plan Optimiser
              </span>
              <span className="text-xs font-semibold text-emerald-800">
                Auto-tuned
              </span>
            </div>
            <h3 className="text-lg font-bold text-slate-900">
              {mixedPlan.reservedCount} Reserved + On-Demand Peaks
            </h3>
            <p className="text-xs text-slate-600 mt-1">
              Optimal base/burst split on <span className="font-semibold">{mixedPlan.vmName}</span>{" "}
              (peak {mixedPlan.peakInstances} instances).
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div className="bg-white/80 rounded-xl p-3 border border-emerald-100">
                <p className="text-[11px] text-slate-500">Reserved Base (720h)</p>
                <p className="font-bold text-slate-900 mt-0.5">
                  {formatINR(mixedPlan.reservedMonthlyCost)}
                </p>
              </div>
              <div className="bg-white/80 rounded-xl p-3 border border-emerald-100">
                <p className="text-[11px] text-slate-500">On-Demand Burst</p>
                <p className="font-bold text-slate-900 mt-0.5">
                  {formatINR(mixedPlan.onDemandBurstMonthlyCost)}
                </p>
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-emerald-200/70 flex items-center justify-between text-xs">
              <span className="text-slate-600">vs All On-Demand</span>
              <span className="font-semibold text-emerald-700">
                {mixedPlan.savingsVsAllOnDemand >= 0 ? "Saves " : "+"}
                {formatINR(Math.abs(mixedPlan.savingsVsAllOnDemand))}/mo
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between text-xs">
              <span className="text-slate-600">vs All Reserved</span>
              <span className="font-semibold text-emerald-700">
                {mixedPlan.savingsVsAllReserved >= 0 ? "Saves " : "+"}
                {formatINR(Math.abs(mixedPlan.savingsVsAllReserved))}/mo
              </span>
            </div>
          </div>

          {/* VM Size quick comparison */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
              IaaS VM Size Compute Matrix
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-500 text-left">
                    <th className="py-1.5 font-medium">Size</th>
                    <th className="py-1.5 font-medium text-right">Peak</th>
                    <th className="py-1.5 font-medium text-right">On-Demand</th>
                    <th className="py-1.5 font-medium text-right">Mixed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {vmSizeComparison.map((v) => (
                    <tr
                      key={v.vmSize}
                      className={cn(
                        v.vmSize === result.selectedVmSize && "bg-indigo-50/60"
                      )}
                    >
                      <td className="py-2 font-medium text-slate-800 capitalize">
                        {v.vmSize}
                        {v.vmSize === result.selectedVmSize && (
                          <span className="ml-1.5 text-[10px] text-indigo-600 font-semibold">
                            active
                          </span>
                        )}
                      </td>
                      <td className="py-2 text-right text-slate-600">{v.peakInstances}</td>
                      <td className="py-2 text-right text-slate-700">
                        {formatINR(v.onDemandCompute)}
                      </td>
                      <td className="py-2 text-right font-semibold text-emerald-700">
                        {formatINR(v.mixedCompute)}
                        <span className="text-[10px] font-normal text-slate-400 ml-1">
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
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Detailed ABES Cloud Cost Comparison
            </h3>
            <p className="text-xs text-slate-500">
              30-day billing cycle (720 hours). All costs are simulated.
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wider">
              <tr>
                <th className="py-3 px-5 text-left font-semibold">Option</th>
                <th className="py-3 px-4 text-right font-semibold">Compute</th>
                <th className="py-3 px-4 text-right font-semibold">Storage</th>
                <th className="py-3 px-4 text-right font-semibold">Data Out</th>
                <th className="py-3 px-5 text-right font-semibold">Total / Month</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {costs.map((c) => (
                <tr
                  key={c.id}
                  className={cn(
                    "transition-colors hover:bg-slate-50/70",
                    c.isCheapest && "bg-emerald-50/50"
                  )}
                >
                  <td className="py-3 px-5">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900">{c.label}</span>
                      {c.isCheapest && (
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                          Cheapest
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{c.subtitle}</p>
                  </td>
                  <td className="py-3 px-4 text-right font-medium text-slate-700">
                    {formatINR(c.compute)}
                  </td>
                  <td className="py-3 px-4 text-right text-slate-600">
                    {formatINR(c.storage)}
                  </td>
                  <td className="py-3 px-4 text-right text-slate-600">
                    {formatINR(c.transfer)}
                  </td>
                  <td className="py-3 px-5 text-right font-bold text-slate-900">
                    {formatINR(c.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Elasticity Simulator */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              24-Hour Elasticity Simulator ({elasticity.unitLabel})
            </h3>
            <p className="text-xs text-slate-500">
              Effective capacity: {elasticity.effectiveCapacityPerInstance} req/s per instance
              (70% target) · Scale-up delay: 1 hour
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
              Peak: <strong>{elasticity.peakRps} req/s</strong>
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700">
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
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#475569" }} />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: "#475569" }}
                label={{
                  value: "Instances",
                  angle: -90,
                  position: "insideLeft",
                  style: { fontSize: 11, fill: "#64748b" },
                }}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: "12px",
                  border: "1px solid #e2e8f0",
                  fontSize: "12px",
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
                fill="#c7d2fe"
                stroke="#4f46e5"
                strokeWidth={2}
                fillOpacity={0.55}
              />
              <Line
                type="stepAfter"
                dataKey="servingInstances"
                name="Serving (1h Scale-Up Delay)"
                stroke="#059669"
                strokeWidth={2.5}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="fixedPeakInstances"
                name="Fixed Peak Provisioning"
                stroke="#94a3b8"
                strokeWidth={2}
                strokeDasharray="6 4"
                dot={false}
              />
              {elasticity.slaBreachHours.map((b) => (
                <ReferenceDot
                  key={b.hour}
                  x={b.label}
                  y={b.servingInstances}
                  r={5}
                  fill="#e11d48"
                  stroke="#fff"
                  strokeWidth={2}
                />
              ))}
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* SLA Breach Hours list */}
        {elasticity.slaBreachCount > 0 ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4">
            <div className="flex items-center gap-2 text-rose-800 font-semibold text-sm mb-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              {elasticity.slaBreachCount} SLA Breach Hour
              {elasticity.slaBreachCount === 1 ? "" : "s"} Detected (Scale-Up Delay)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-rose-700/80 border-b border-rose-200 text-left">
                    <th className="py-1.5 pr-3 font-medium">Hour</th>
                    <th className="py-1.5 px-3 font-medium text-right">Traffic</th>
                    <th className="py-1.5 px-3 font-medium text-right">Needed</th>
                    <th className="py-1.5 px-3 font-medium text-right">Serving</th>
                    <th className="py-1.5 pl-3 font-medium text-right">Shortfall</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rose-100">
                  {elasticity.slaBreachHours.map((b) => (
                    <tr key={b.hour} className="text-rose-900">
                      <td className="py-1.5 pr-3 font-mono font-semibold flex items-center gap-1.5">
                        <Clock className="h-3 w-3 text-rose-500" />
                        {b.label}
                      </td>
                      <td className="py-1.5 px-3 text-right">{b.rps} req/s</td>
                      <td className="py-1.5 px-3 text-right">{b.neededInstances}</td>
                      <td className="py-1.5 px-3 text-right">{b.servingInstances}</td>
                      <td className="py-1.5 pl-3 text-right font-semibold text-rose-700">
                        -{b.shortfallRps} req/s ({b.shortfallInstances} inst)
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 flex items-center gap-2 text-emerald-800 text-sm">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>
              No SLA breaches under the 1-hour scale-up delay for this traffic curve.
            </span>
          </div>
        )}
      </div>

      {/* Bonus: 48-Month Break-Even Chart */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-semibold text-slate-900">
                48-Month Break-Even Analysis
              </h3>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                Bonus
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Cumulative spend showing the month when On-Premise becomes cheaper than Cloud.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <BreakEvenBadge label="vs On-Demand IaaS" month={breakEven.breakEvenMonths.vsIaasOnDemand} />
          <BreakEvenBadge label="vs Reserved IaaS" month={breakEven.breakEvenMonths.vsIaasReserved} />
          <BreakEvenBadge label="vs Mixed IaaS" month={breakEven.breakEvenMonths.vsIaasMixed} />
          <BreakEvenBadge label="vs PaaS" month={breakEven.breakEvenMonths.vsPaas} />
        </div>

        <div className="h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={breakEvenChartData}
              margin={{ top: 10, right: 16, left: 6, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="month"
                tick={{ fontSize: 11, fill: "#475569" }}
                tickFormatter={(m) => `M${m}`}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "#475569" }}
                tickFormatter={(v) =>
                  v >= 100000 ? `₹${(v / 100000).toFixed(1)}L` : `₹${Math.round(v / 1000)}k`
                }
              />
              <Tooltip
                labelFormatter={(m) => `Month ${m}`}
                formatter={(value: unknown) => formatINR(Number(value))}
                contentStyle={{
                  borderRadius: "12px",
                  border: "1px solid #e2e8f0",
                  fontSize: "12px",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Line
                type="monotone"
                dataKey="onPremise"
                name="On-Premise"
                stroke="#0f172a"
                strokeWidth={2.5}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="iaasOnDemand"
                name="On-Demand IaaS"
                stroke="#4f46e5"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="iaasMixed"
                name="Mixed IaaS"
                stroke="#10b981"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="paas"
                name="PaaS"
                stroke="#f59e0b"
                strokeWidth={2}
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
  tone: "emerald" | "indigo" | "blue" | "rose";
}) {
  const palette = {
    emerald: "bg-emerald-50 text-emerald-700 border-emerald-100",
    indigo: "bg-indigo-50 text-indigo-700 border-indigo-100",
    blue: "bg-blue-50 text-blue-700 border-blue-100",
    rose: "bg-rose-50 text-rose-700 border-rose-100",
  }[tone];

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-slate-500">{title}</p>
        <div className={cn("h-8 w-8 rounded-lg flex items-center justify-center border shrink-0", palette)}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className="text-2xl font-bold text-slate-900 mt-2 tracking-tight">{value}</p>
      <p className="text-xs text-slate-500 mt-1 truncate">{subtitle}</p>
    </div>
  );
}

function BreakEvenBadge({ label, month }: { label: string; month: number | null }) {
  return (
    <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2">
      <p className="text-[11px] text-slate-500">{label}</p>
      <p className="text-sm font-bold text-slate-900 mt-0.5">
        {month ? `Month ${month}` : "> 48 months"}
      </p>
    </div>
  );
}
