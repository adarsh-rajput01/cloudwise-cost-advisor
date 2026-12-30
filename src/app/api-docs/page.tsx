"use client";

import { useState } from "react";
import { Code2, Play, Loader2, CheckCircle2 } from "lucide-react";

const SAMPLE_PAYLOAD = JSON.stringify(
  {
    name: "API Test Workload",
    users: 450,
    trafficCurve: [
      20, 15, 10, 10, 15, 25, 45, 80, 120, 160, 210, 260,
      320, 290, 180, 140, 170, 230, 310, 380, 340, 220, 110, 45,
    ],
    storageGb: 250,
    dataOutGb: 180,
    osControlNeeded: false,
    dataMustStayOnCampus: false,
  },
  null,
  2
);

export default function ApiDocsPage() {
  const [payload, setPayload] = useState(SAMPLE_PAYLOAD);
  const [response, setResponse] = useState<string | null>(null);
  const [status, setStatus] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  const testEstimate = async () => {
    setLoading(true);
    setResponse(null);
    try {
      const res = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
      });
      setStatus(res.status);
      const data = await res.json();
      setResponse(JSON.stringify(data, null, 2));
    } catch (err) {
      setStatus(500);
      setResponse(String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-100 px-2.5 py-1 rounded-full mb-2">
          <Code2 className="h-3.5 w-3.5" />
          REST API Reference
        </span>
        <h1 className="text-3xl font-bold text-slate-900">API Documentation</h1>
        <p className="text-sm text-slate-600 mt-1">
          Every endpoint is stateless, JSON-encoded, and validated with Zod.
        </p>
      </div>

      {/* Endpoints overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[
          { method: "GET", path: "/health", desc: "Deployment health check returning roll_no, problem (2), and commit." },
          { method: "POST", path: "/api/estimate", desc: "Full cost breakdown, recommendation, elasticity simulation, mixed plan, and break-even." },
          { method: "GET", path: "/api/scenarios", desc: "Lists all saved scenarios from Postgres (or local JSON fallback)." },
          { method: "POST", path: "/api/scenarios", desc: "Saves a workload scenario and returns its shareable /scenario/{id} URL." },
          { method: "GET", path: "/api/scenarios/{id}", desc: "Fetches a single saved scenario by ID." },
          { method: "DELETE", path: "/api/scenarios/{id}", desc: "Deletes a saved scenario by ID." },
          { method: "POST", path: "/api/parse-workload", desc: "Converts a plain-English workload description into structured workload JSON." },
        ].map((ep) => (
          <div key={`${ep.method}-${ep.path}`} className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center gap-2 font-mono text-sm">
              <span
                className={
                  ep.method === "GET"
                    ? "px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-xs font-bold"
                    : ep.method === "POST"
                    ? "px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 text-xs font-bold"
                    : "px-2 py-0.5 rounded bg-rose-100 text-rose-800 text-xs font-bold"
                }
              >
                {ep.method}
              </span>
              <span className="font-semibold text-slate-900">{ep.path}</span>
            </div>
            <p className="text-xs text-slate-600 mt-1.5">{ep.desc}</p>
          </div>
        ))}
      </div>

      {/* Live Playground */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Interactive Playground — POST /api/estimate
            </h2>
            <p className="text-xs text-slate-500">
              Edit the workload JSON below and click &ldquo;Send Request&rdquo; to inspect the live response.
            </p>
          </div>
          <button
            onClick={testEstimate}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-medium cursor-pointer shrink-0"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            Send Request
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
              Request Body
            </label>
            <textarea
              value={payload}
              onChange={(e) => setPayload(e.target.value)}
              rows={16}
              className="w-full rounded-xl border border-slate-300 bg-slate-950 text-indigo-200 font-mono text-xs p-3.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Response
              </label>
              {status !== null && (
                <span className="inline-flex items-center gap-1 text-xs font-mono font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  HTTP {status}
                </span>
              )}
            </div>
            <pre className="w-full h-[304px] overflow-auto rounded-xl border border-slate-300 bg-slate-950 text-emerald-300 font-mono text-xs p-3.5">
              {response ?? "// Click 'Send Request' to see the JSON breakdown here."}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
