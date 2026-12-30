import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, GitCompareArrows } from "lucide-react";
import { getScenarioById } from "@/lib/storage";
import { ResultsDashboard } from "@/components/ResultsDashboard";

export const dynamic = "force-dynamic";

export default async function ScenarioDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const scenario = await getScenarioById(id);

  if (!scenario) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            href="/scenarios"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Saved Scenarios
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            {scenario.name}
          </h1>
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5" />
            Saved on {new Date(scenario.createdAt).toLocaleString("en-IN")} · ID:{" "}
            <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-700">
              {scenario.id}
            </code>
          </p>
        </div>

        <Link
          href={`/compare?a=${encodeURIComponent(scenario.id)}`}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-800 shadow-xs shrink-0"
        >
          <GitCompareArrows className="h-4 w-4 text-indigo-600" />
          Compare With Another
        </Link>
      </div>

      <ResultsDashboard
        result={scenario.estimation}
        shareUrl={`/scenario/${scenario.id}`}
      />
    </div>
  );
}
