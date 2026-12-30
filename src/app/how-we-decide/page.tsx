import { Scale, CheckCircle2, Cpu, ShieldCheck, BookOpen } from "lucide-react";
import { ABES_RATE_CARD, SYSTEM_PARAMS } from "@/lib/config";
import { formatINR } from "@/lib/validation";

const SERVICE_RULES = [
  {
    id: "S1",
    condition: "OS-level control needed = true",
    recommendation: "IaaS",
    why: "Custom kernels, SSH root access, OS packages, or low-level networking require full virtual machine control.",
  },
  {
    id: "S2",
    condition: "No OS control, Users ≤ 50, SaaS cost within 15% of lowest cloud option",
    recommendation: "SaaS",
    why: "For small teams without custom infrastructure needs, SaaS removes ops overhead at competitive per-user pricing.",
  },
  {
    id: "S3",
    condition: "No OS control AND Peak-to-Average traffic ratio ≥ 2.0×",
    recommendation: "PaaS",
    why: "Spiky demand benefits from managed horizontal auto-scaling without paying to manage idle VMs.",
  },
  {
    id: "S4",
    condition: "No OS control AND PaaS monthly total ≤ cheapest IaaS total",
    recommendation: "PaaS",
    why: "When PaaS is cheaper or equal to IaaS, managed runtime saves engineering time with no extra cost.",
  },
  {
    id: "S5",
    condition: "Otherwise (steady high-throughput traffic where IaaS is cheaper)",
    recommendation: "IaaS",
    why: "Predictable, heavy traffic achieves lower unit compute costs on Reserved or Mixed IaaS instances.",
  },
];

const DEPLOYMENT_RULES = [
  {
    id: "D1",
    condition: "Workload shared across multiple institutions = true",
    recommendation: "Community",
    why: "Several colleges or departments with shared compliance requirements pool infrastructure cost.",
  },
  {
    id: "D2",
    condition: "Data must stay on campus = true AND (Peak/Avg ≥ 1.8× OR Peak > 200 req/s)",
    recommendation: "Hybrid",
    why: "Sensitive data stays inside campus servers while unpredictable stateless spikes burst to the public cloud.",
  },
  {
    id: "D3",
    condition: "Data must stay on campus = true with steady/moderate load",
    recommendation: "Private",
    why: "Dedicated on-premise/private infrastructure keeps all data local without needing elastic cloud bursting.",
  },
  {
    id: "D4",
    condition: "Data does not need to stay on campus & single organisation",
    recommendation: "Public",
    why: "Maximum elasticity, pay-as-you-go economics, and zero upfront hardware CapEx.",
  },
];

export default function HowWeDecidePage() {
  return (
    <div className="space-y-8">
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-100 px-2.5 py-1 rounded-full mb-2">
          <Scale className="h-3.5 w-3.5" />
          Transparent Decision Rules
        </span>
        <h1 className="text-3xl font-bold text-slate-900">How We Decide</h1>
        <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
          Every recommendation in CloudWise is deterministic and explainable. Below is the complete
          set of rules, system parameters, formulas, and the ABES Cloud rate card.
        </p>
      </div>

      {/* System Parameters */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
          <Cpu className="h-5 w-5 text-indigo-600" />
          System Parameters (stored in <code className="font-mono text-sm bg-slate-100 px-2 py-0.5 rounded">src/lib/config.ts</code>)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
            <p className="text-xs text-slate-500">Target Utilisation</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">
              {SYSTEM_PARAMS.targetUtilisation * 100}%
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
            <p className="text-xs text-slate-500">Minimum Instances</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">
              {SYSTEM_PARAMS.minInstances} / hour
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
            <p className="text-xs text-slate-500">Scale-Up Delay</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">
              {SYSTEM_PARAMS.scaleUpDelayHours} hour
            </p>
          </div>
        </div>
        <div className="rounded-xl bg-indigo-50 border border-indigo-100 p-4 text-sm text-indigo-900 font-mono">
          instances_needed(h) = max(min_instances, ceil(rps(h) ÷ (capacity × target_utilisation)))
        </div>
      </section>

      {/* Service Model Rules */}
      <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-indigo-600" />
          <h2 className="text-lg font-semibold text-slate-900">
            Service Model Rules (evaluated top-to-bottom)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-600">
              <tr>
                <th className="py-3 px-5 text-left font-semibold">Rule</th>
                <th className="py-3 px-4 text-left font-semibold">Condition</th>
                <th className="py-3 px-4 text-left font-semibold">Result</th>
                <th className="py-3 px-5 text-left font-semibold">Rationale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {SERVICE_RULES.map((r) => (
                <tr key={r.id}>
                  <td className="py-3 px-5 font-mono font-bold text-indigo-600">{r.id}</td>
                  <td className="py-3 px-4 font-medium text-slate-900">{r.condition}</td>
                  <td className="py-3 px-4">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold text-xs border border-indigo-100">
                      <CheckCircle2 className="h-3 w-3" />
                      {r.recommendation}
                    </span>
                  </td>
                  <td className="py-3 px-5 text-slate-600 text-xs">{r.why}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Deployment Model Rules */}
      <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-emerald-600" />
          <h2 className="text-lg font-semibold text-slate-900">
            Deployment Model Rules (evaluated top-to-bottom)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-600">
              <tr>
                <th className="py-3 px-5 text-left font-semibold">Rule</th>
                <th className="py-3 px-4 text-left font-semibold">Condition</th>
                <th className="py-3 px-4 text-left font-semibold">Result</th>
                <th className="py-3 px-5 text-left font-semibold">Rationale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {DEPLOYMENT_RULES.map((r) => (
                <tr key={r.id}>
                  <td className="py-3 px-5 font-mono font-bold text-emerald-600">{r.id}</td>
                  <td className="py-3 px-4 font-medium text-slate-900">{r.condition}</td>
                  <td className="py-3 px-4">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold text-xs border border-emerald-100">
                      <CheckCircle2 className="h-3 w-3" />
                      {r.recommendation}
                    </span>
                  </td>
                  <td className="py-3 px-5 text-slate-600 text-xs">{r.why}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ABES Cloud Rate Card */}
      <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-lg font-semibold text-slate-900">
            ABES Cloud Rate Card (Fictional Provider)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            All prices are simulated for a 30-day (720-hour) billing month.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-600">
              <tr>
                <th className="py-3 px-5 text-left font-semibold">Option</th>
                <th className="py-3 px-4 text-left font-semibold">Price</th>
                <th className="py-3 px-5 text-left font-semibold">Capacity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-3 px-5 font-medium">IaaS VM Small (2 vCPU, 4 GB)</td>
                <td className="py-3 px-4">₹{ABES_RATE_CARD.iaasVms.small.pricePerHour} / hour</td>
                <td className="py-3 px-5">{ABES_RATE_CARD.iaasVms.small.capacityRps} req/s</td>
              </tr>
              <tr>
                <td className="py-3 px-5 font-medium">IaaS VM Medium (4 vCPU, 8 GB)</td>
                <td className="py-3 px-4">₹{ABES_RATE_CARD.iaasVms.medium.pricePerHour} / hour</td>
                <td className="py-3 px-5">{ABES_RATE_CARD.iaasVms.medium.capacityRps} req/s</td>
              </tr>
              <tr>
                <td className="py-3 px-5 font-medium">IaaS VM Large (8 vCPU, 16 GB)</td>
                <td className="py-3 px-4">₹{ABES_RATE_CARD.iaasVms.large.pricePerHour} / hour</td>
                <td className="py-3 px-5">{ABES_RATE_CARD.iaasVms.large.capacityRps} req/s</td>
              </tr>
              <tr>
                <td className="py-3 px-5 font-medium">Reserved IaaS (any size)</td>
                <td className="py-3 px-4">40% off, charged for all 720 hours/month</td>
                <td className="py-3 px-5">Same as on-demand</td>
              </tr>
              <tr>
                <td className="py-3 px-5 font-medium">PaaS App Instance</td>
                <td className="py-3 px-4">₹{ABES_RATE_CARD.paas.pricePerHour} / hour</td>
                <td className="py-3 px-5">{ABES_RATE_CARD.paas.capacityRps} req/s</td>
              </tr>
              <tr>
                <td className="py-3 px-5 font-medium">SaaS Subscription</td>
                <td className="py-3 px-4">₹{ABES_RATE_CARD.saas.pricePerUserPerMonth} / user / month</td>
                <td className="py-3 px-5">Unlimited</td>
              </tr>
              <tr>
                <td className="py-3 px-5 font-medium">On-Premise Server (= VM Large)</td>
                <td className="py-3 px-4">
                  {formatINR(ABES_RATE_CARD.onPremise.oneTimeCost)} over 36 mo +{" "}
                  {formatINR(ABES_RATE_CARD.onPremise.monthlyPowerAndUpkeep)}/mo upkeep
                </td>
                <td className="py-3 px-5">{ABES_RATE_CARD.onPremise.capacityRps} req/s</td>
              </tr>
              <tr>
                <td className="py-3 px-5 font-medium">Storage</td>
                <td className="py-3 px-4">₹{ABES_RATE_CARD.storagePerGbMonth} / GB-month</td>
                <td className="py-3 px-5">—</td>
              </tr>
              <tr>
                <td className="py-3 px-5 font-medium">Data Transfer Out</td>
                <td className="py-3 px-4">₹{ABES_RATE_CARD.dataTransferOutPerGb} / GB</td>
                <td className="py-3 px-5">—</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
