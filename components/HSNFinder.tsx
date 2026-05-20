"use client";

import { useState } from "react";
import { Search, Loader2, CheckCircle, AlertCircle } from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

type HSNResult = {
  hsn_code: string;
  description: string;
  gst_rate: number;
  cess_rate: number;
  supply_type: "goods" | "services";
  unit: string;
  rationale: string;
};

const EXAMPLES = ["Laptop computer", "Rice (unbranded)", "Consulting services", "Gold jewellery", "Mobile phone", "Software development"];

export default function HSNFinder() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<HSNResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function lookup(q?: string) {
    const desc = (q ?? query).trim();
    if (!desc) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch(`${API_BASE}/hsn-lookup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: desc }),
      });
      if (!res.ok) throw new Error(await res.text());
      setResult(await res.json());
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Lookup failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="p-8">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-slate-900">HSN / SAC Code Finder</h2>
        <p className="text-sm text-slate-500 mt-1">
          Describe any product or service to get the correct HSN/SAC code and applicable GST rate.
        </p>
      </div>

      <div className="space-y-4">
        <div className="flex gap-3">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && lookup()}
            placeholder="e.g. laptop computer, consulting services, gold jewellery..."
            className="flex-1 rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
          <button
            onClick={() => lookup()}
            disabled={loading || !query.trim()}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            {loading ? "Looking up..." : "Find HSN"}
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          <span className="text-xs text-slate-500">Try:</span>
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              onClick={() => { setQuery(ex); lookup(ex); }}
              className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs text-slate-600 hover:bg-slate-50 transition-colors"
            >
              {ex}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="mt-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
          {error}
        </div>
      )}

      {result && (
        <div className="mt-8 space-y-4">
          <div className="flex items-center gap-2 text-green-700">
            <CheckCircle className="h-5 w-5" />
            <span className="font-semibold">Result for &ldquo;{query}&rdquo;</span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
            {[
              {
                label: result.supply_type === "services" ? "SAC Code" : "HSN Code",
                value: result.hsn_code,
                color: "bg-blue-50 border-blue-200",
              },
              {
                label: "GST Rate",
                value: `${result.gst_rate}%`,
                color: result.gst_rate === 0 ? "bg-green-50 border-green-200" : "bg-amber-50 border-amber-200",
              },
              {
                label: "Cess",
                value: result.cess_rate > 0 ? `${result.cess_rate}%` : "None",
                color: "bg-slate-50 border-slate-200",
              },
              {
                label: "Type",
                value: result.supply_type === "services" ? "Service (SAC)" : "Goods (HSN)",
                color: "bg-slate-50 border-slate-200",
              },
            ].map((s) => (
              <div key={s.label} className={`rounded-xl border p-4 ${s.color}`}>
                <div className="text-xs text-slate-500">{s.label}</div>
                <div className="mt-1 text-xl font-bold text-slate-900">{s.value}</div>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Description</div>
            <p className="text-sm text-slate-900">{result.description}</p>
            {result.unit && (
              <p className="text-xs text-slate-500">Unit of measurement: <strong>{result.unit}</strong></p>
            )}
          </div>

          <div className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-800">
            <strong>Rationale: </strong>{result.rationale}
          </div>

          <p className="text-xs text-slate-400">
            Always verify HSN classification with the GST Rate Schedule (Notification 1/2017-CT(Rate) for goods, 11/2017-CT(Rate) for services) or a GST consultant before filing.
          </p>
        </div>
      )}
    </div>
  );
}
