"use client";

import { useState, useRef, useEffect } from "react";
import { ClipboardList, Loader2, CheckCircle, AlertCircle, Copy, Check, Download } from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

const SAMPLE_INVOICES = `B2B,INV-001,27AABCS1234D1ZX,Sharma Electronics,50000,18
B2B,INV-002,29AADCF1234G1ZP,Apex Traders,30000,12
B2B,INV-003,27AABCT5432M1ZR,Metro Supplies,20000,5
B2C,INV-004,,Retail Customer A,10000,18
B2C,INV-005,,Retail Customer B,8000,12`;

async function checkUsage(): Promise<boolean> {
  try {
    const res = await fetch("/api/usage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ feature: "invoices" }),
    });
    return res.status !== 403;
  } catch {
    return true;
  }
}

export default function GSTRFilingPrep() {
  const [invoicesText, setInvoicesText] = useState(SAMPLE_INVOICES);
  const [period, setPeriod] = useState("Oct-2024");
  const [filingType, setFilingType] = useState<"monthly" | "quarterly">("monthly");
  const [loading, setLoading] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [report, setReport] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reportRef.current) {
      reportRef.current.scrollTop = reportRef.current.scrollHeight;
    }
  }, [report]);

  async function prepare() {
    const ok = await checkUsage();
    if (!ok) { setError("Usage limit reached. Please upgrade your plan."); return; }

    setLoading(true);
    setError(null);
    setReport("");

    try {
      const res = await fetch(`${API_BASE}/gstr-prep`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoices_text: invoicesText,
          period,
          filing_type: filingType,
        }),
      });

      if (!res.ok) throw new Error(await res.text());
      if (!res.body) throw new Error("No response body");

      setLoading(false);
      setStreaming(true);

      const reader = res.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        setReport((prev) => prev + decoder.decode(value, { stream: true }));
      }
      setStreaming(false);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to prepare report");
      setLoading(false);
      setStreaming(false);
    }
  }

  function copy() {
    navigator.clipboard.writeText(report);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function downloadTxt() {
    const blob = new Blob([report], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `gstr-prep-${period}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="p-8">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-slate-900">GSTR Filing Prep</h2>
        <p className="text-sm text-slate-500 mt-1">
          Paste your invoice data to generate a GSTR-1 &amp; GSTR-3B filing summary with compliance flags.
        </p>
      </div>

      <div className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Filing Period</label>
            <input
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              placeholder="e.g. Oct-2024"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Filing Type</label>
            <div className="flex gap-2">
              {(["monthly", "quarterly"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setFilingType(t)}
                  className={`rounded-lg px-4 py-2 text-sm font-medium capitalize transition-colors ${
                    filingType === t ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Invoice Data
            <span className="ml-2 text-xs text-slate-400">Format: type (B2B/B2C), invoice_no, buyer_gstin, buyer_name, taxable_value, gst_rate</span>
          </label>
          <textarea
            value={invoicesText}
            onChange={(e) => setInvoicesText(e.target.value)}
            rows={8}
            className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-mono text-xs text-slate-900 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <button
          onClick={prepare}
          disabled={loading || streaming || !invoicesText.trim()}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
        >
          {loading || streaming ? <Loader2 className="h-4 w-4 animate-spin" /> : <ClipboardList className="h-4 w-4" />}
          {loading ? "Analysing invoices..." : streaming ? "Generating report..." : "Prepare filing report"}
        </button>
      </div>

      {error && (
        <div className="mt-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
          {error}
        </div>
      )}

      {(report || streaming) && (
        <div className="mt-6">
          <div className="mb-3 flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              {streaming ? (
                <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
              ) : (
                <CheckCircle className="h-4 w-4 text-green-600" />
              )}
              <span className="text-sm font-semibold text-slate-700">
                {streaming ? "Generating filing report..." : "Filing report ready"}
              </span>
            </div>
            {!streaming && report && (
              <div className="flex items-center gap-2">
                <button
                  onClick={copy}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? "Copied!" : "Copy"}
                </button>
                <button
                  onClick={downloadTxt}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                  .txt
                </button>
              </div>
            )}
          </div>
          <div
            ref={reportRef}
            className="max-h-[600px] overflow-y-auto rounded-xl border border-slate-200 bg-white p-6"
          >
            <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-slate-800">{report}</pre>
            {streaming && <span className="inline-block h-4 w-0.5 animate-pulse bg-blue-600 ml-0.5" />}
          </div>
        </div>
      )}
    </div>
  );
}
