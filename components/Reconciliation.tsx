"use client";

import { useState } from "react";
import { BarChart3, Loader2, CheckCircle, AlertCircle, AlertTriangle, Info, Download } from "lucide-react";
import type { PlanId } from "@/lib/plans";
import { downloadReconciliationPDF } from "@/lib/pdf";

type MismatchRecord = {
  invoice_number: string;
  supplier_gstin: string;
  mismatch_type: string;
  description: string;
  books_value: number | null;
  gstr2b_value: number | null;
  difference: number;
  itc_at_risk: number;
  severity: "HIGH" | "MEDIUM" | "LOW";
};

type ReconciliationReport = {
  period: string;
  total_invoices_books: number;
  total_invoices_2b: number;
  matched_invoices: number;
  mismatches: MismatchRecord[];
  total_itc_claimed: number;
  total_itc_at_risk: number;
  eligible_itc: number;
  summary: string;
};

type Props = {
  onLimitReached: (plan: PlanId, feature: string) => void;
  onResultSaved: () => void;
};

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

const fmt = (n: number | null) =>
  n == null
    ? "—"
    : new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

const SAMPLE_BOOKS = `INV-001,27AABCS1234D1ZX,18000,3240
INV-002,29AADCF1234G1ZP,50000,9000
INV-003,27AABCT5432M1ZR,30000,5400
INV-004,27AABCR4567J1ZQ,25000,4500
INV-005,29AADCB9876H1ZW,20000,3600`;

const SAMPLE_2B = `INV-001,27AABCS1234D1ZX,18000,3240
INV-002,29AADCF1234G1ZP,50000,6000
INV-003,27AABCT5432M1ZR,30000,5400
INV-006,27AABCX9988Z1ZS,15000,2700`;

const severityColors: Record<string, string> = {
  HIGH: "bg-red-100 text-red-700 border-red-200",
  MEDIUM: "bg-amber-100 text-amber-700 border-amber-200",
  LOW: "bg-green-100 text-green-700 border-green-200",
};

const severityIcon = (s: string) => {
  if (s === "HIGH") return <AlertTriangle className="h-3.5 w-3.5" />;
  if (s === "MEDIUM") return <AlertCircle className="h-3.5 w-3.5" />;
  return <Info className="h-3.5 w-3.5" />;
};

async function checkAndIncrementUsage(feature: "reconciliations"): Promise<{ ok: boolean; plan?: PlanId }> {
  try {
    const res = await fetch("/api/usage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ feature }),
    });
    if (res.status === 403) {
      const data = await res.json();
      return { ok: false, plan: data.plan };
    }
    return { ok: true };
  } catch {
    return { ok: true };
  }
}

async function saveToHistory(report: ReconciliationReport) {
  try {
    await fetch("/api/history", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "reconciliation",
        title: `Reconciliation — ${report.period}`,
        summary: `${report.mismatches.length} mismatches • ITC at risk: ${fmt(report.total_itc_at_risk)}`,
        output: report,
      }),
    });
  } catch {}
}

function downloadTxt(report: ReconciliationReport) {
  const lines = [
    `GSTR-2B RECONCILIATION REPORT`,
    `Period: ${report.period}`,
    ``,
    `SUMMARY`,
    `Total ITC Claimed: ${fmt(report.total_itc_claimed)}`,
    `Safe ITC: ${fmt(report.eligible_itc)}`,
    `ITC at Risk: ${fmt(report.total_itc_at_risk)}`,
    `Mismatches: ${report.mismatches.length}`,
    ``,
    `MISMATCHES`,
    ...report.mismatches.map(
      (m) =>
        `[${m.severity}] ${m.invoice_number} | ${m.mismatch_type} | Books: ${fmt(m.books_value)} | 2B: ${fmt(m.gstr2b_value)} | Diff: ${fmt(m.difference)}`
    ),
    ``,
    `AI ANALYSIS`,
    report.summary,
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `reconciliation-${report.period}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function Reconciliation({ onLimitReached, onResultSaved }: Props) {
  const [period, setPeriod] = useState("Oct-2024");
  const [books, setBooks] = useState(SAMPLE_BOOKS);
  const [gstr2b, setGstr2b] = useState(SAMPLE_2B);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ReconciliationReport | null>(null);

  async function reconcile() {
    const usage = await checkAndIncrementUsage("reconciliations");
    if (!usage.ok) {
      onLimitReached(usage.plan ?? "free", "Reconciliation");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const booksRows = books.trim().split("\n").map((r) => {
        const [invoice_number, supplier_gstin, taxable_value, tax_amount] = r.split(",");
        return {
          invoice_number: invoice_number.trim(),
          supplier_gstin: supplier_gstin.trim(),
          taxable_value: parseFloat(taxable_value),
          tax_amount: parseFloat(tax_amount),
        };
      });
      const gstr2bRows = gstr2b.trim().split("\n").map((r) => {
        const [invoice_number, supplier_gstin, taxable_value, tax_amount] = r.split(",");
        return {
          invoice_number: invoice_number.trim(),
          supplier_gstin: supplier_gstin.trim(),
          taxable_value: parseFloat(taxable_value),
          tax_amount: parseFloat(tax_amount),
        };
      });

      const res = await fetch(`${API_BASE}/reconcile`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ period, books_data: booksRows, gstr2b_data: gstr2bRows }),
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      setResult(data);
      await saveToHistory(data);
      onResultSaved();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Reconciliation failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="p-8">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-slate-900">GSTR-2B Reconciliation</h2>
        <p className="text-sm text-slate-500 mt-1">
          Paste your purchase register and GSTR-2B data (CSV: invoice_no, gstin, taxable, tax).
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">Period</label>
          <input
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            placeholder="e.g. Oct-2024"
            className="w-full max-w-xs rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Purchase Register (Books)
              <span className="ml-2 text-xs text-slate-400">invoice_no, gstin, taxable, tax</span>
            </label>
            <textarea
              value={books}
              onChange={(e) => setBooks(e.target.value)}
              rows={7}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-mono text-xs text-slate-900 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              GSTR-2B Data
              <span className="ml-2 text-xs text-slate-400">invoice_no, gstin, taxable, tax</span>
            </label>
            <textarea
              value={gstr2b}
              onChange={(e) => setGstr2b(e.target.value)}
              rows={7}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-mono text-xs text-slate-900 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>

        <button
          onClick={reconcile}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <BarChart3 className="h-4 w-4" />}
          Run reconciliation
        </button>
      </div>

      {error && (
        <div className="mt-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
          {error}
        </div>
      )}

      {result && (
        <ReconciliationResult
          data={result}
          onDownload={() => downloadTxt(result)}
          onDownloadPDF={() => downloadReconciliationPDF(result)}
        />
      )}
    </div>
  );
}

function ReconciliationResult({ data, onDownload, onDownloadPDF }: { data: ReconciliationReport; onDownload: () => void; onDownloadPDF: () => void }) {
  return (
    <div className="mt-8 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-green-700">
          <CheckCircle className="h-5 w-5" />
          <span className="font-semibold">Reconciliation complete — {data.period}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onDownload}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors"
          >
            <Download className="h-3.5 w-3.5" />
            .txt
          </button>
          <button
            onClick={onDownloadPDF}
            className="flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100 transition-colors"
          >
            <Download className="h-3.5 w-3.5" />
            .pdf
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Total ITC Claimed", value: fmt(data.total_itc_claimed), color: "bg-slate-50 border-slate-200" },
          { label: "Safe ITC", value: fmt(data.eligible_itc), color: "bg-green-50 border-green-200" },
          { label: "ITC at Risk", value: fmt(data.total_itc_at_risk), color: "bg-red-50 border-red-200" },
          {
            label: "Mismatches",
            value: String(data.mismatches.length),
            color: data.mismatches.length > 0 ? "bg-amber-50 border-amber-200" : "bg-green-50 border-green-200",
          },
        ].map((s) => (
          <div key={s.label} className={`rounded-xl border p-4 ${s.color}`}>
            <div className="text-xs text-slate-500">{s.label}</div>
            <div className="mt-1 text-xl font-bold text-slate-900">{s.value}</div>
          </div>
        ))}
      </div>

      {data.mismatches.length > 0 && (
        <div>
          <h3 className="mb-3 text-sm font-semibold text-slate-700">Mismatches Detected</h3>
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  {["Invoice", "GSTIN", "Type", "Books", "GSTR-2B", "Diff", "ITC at Risk", "Severity"].map((h) => (
                    <th key={h} className="px-4 py-2.5 text-left text-xs font-semibold text-slate-600">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.mismatches.map((m, i) => (
                  <tr key={i} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs font-medium text-slate-900">{m.invoice_number}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{m.supplier_gstin}</td>
                    <td className="px-4 py-3 text-xs text-slate-700">{m.mismatch_type.replace(/_/g, " ")}</td>
                    <td className="px-4 py-3 text-xs text-slate-900">{fmt(m.books_value)}</td>
                    <td className="px-4 py-3 text-xs text-slate-900">{fmt(m.gstr2b_value)}</td>
                    <td className="px-4 py-3 text-xs font-semibold text-red-600">{fmt(m.difference)}</td>
                    <td className="px-4 py-3 text-xs font-semibold text-red-700">{fmt(m.itc_at_risk)}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold ${severityColors[m.severity]}`}>
                        {severityIcon(m.severity)} {m.severity}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-blue-100 bg-blue-50 p-5">
        <h3 className="mb-2 text-sm font-semibold text-blue-900">AI Analysis & Recommendations</h3>
        <pre className="whitespace-pre-wrap text-sm text-blue-800 font-sans leading-relaxed">{data.summary}</pre>
      </div>
    </div>
  );
}
