"use client";

import { useState, useRef } from "react";
import { Upload, FileText, Loader2, CheckCircle, AlertCircle, Download } from "lucide-react";
import type { PlanId } from "@/lib/plans";
import { downloadInvoicePDF } from "@/lib/pdf";

type LineItem = {
  description: string;
  hsn_code: string;
  quantity: number;
  unit: string;
  unit_price: number;
  taxable_value: number;
  cgst_rate: number;
  cgst_amount: number;
  sgst_rate: number;
  sgst_amount: number;
  igst_rate?: number;
  igst_amount?: number;
};

type ParsedInvoice = {
  invoice_number: string;
  invoice_date: string;
  supplier_name: string;
  supplier_gstin: string;
  buyer_name: string;
  buyer_gstin: string;
  place_of_supply: string;
  taxable_value: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  total_tax: number;
  total_amount: number;
  supply_type: string;
  reverse_charge: boolean;
  confidence: number;
  line_items: LineItem[];
};

type Props = {
  onLimitReached: (plan: PlanId, feature: string) => void;
  onResultSaved: () => void;
};

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

const fmt = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(n);

const pct = (n: number) => `${(n * 100).toFixed(0)}%`;

async function checkAndIncrementUsage(feature: "invoices"): Promise<{ ok: boolean; error?: string; plan?: PlanId }> {
  try {
    const res = await fetch("/api/usage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ feature }),
    });
    if (res.status === 403) {
      const data = await res.json();
      return { ok: false, error: "limit_reached", plan: data.plan };
    }
    return { ok: res.ok };
  } catch {
    return { ok: true }; // fail open if usage API is down
  }
}

async function saveToHistory(invoice: ParsedInvoice) {
  try {
    await fetch("/api/history", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "invoice",
        title: `${invoice.invoice_number} — ${invoice.supplier_name}`,
        summary: `${fmt(invoice.total_amount)} • ${invoice.supply_type} • ${invoice.invoice_date}`,
        output: invoice,
      }),
    });
  } catch {}
}

function downloadTxt(invoice: ParsedInvoice) {
  const lines = [
    `PARSED INVOICE`,
    `Invoice No: ${invoice.invoice_number}`,
    `Date: ${invoice.invoice_date}`,
    `Supplier: ${invoice.supplier_name} (${invoice.supplier_gstin})`,
    `Buyer: ${invoice.buyer_name} (${invoice.buyer_gstin})`,
    `Place of Supply: ${invoice.place_of_supply}`,
    `Supply Type: ${invoice.supply_type}`,
    `Reverse Charge: ${invoice.reverse_charge ? "Yes" : "No"}`,
    ``,
    `Taxable Value: ${fmt(invoice.taxable_value)}`,
    `CGST: ${fmt(invoice.cgst_amount)}`,
    `SGST: ${fmt(invoice.sgst_amount)}`,
    `IGST: ${fmt(invoice.igst_amount)}`,
    `Total Tax: ${fmt(invoice.total_tax)}`,
    `Total Amount: ${fmt(invoice.total_amount)}`,
    ``,
    `LINE ITEMS`,
    ...invoice.line_items.map(
      (i) => `${i.description} | HSN ${i.hsn_code} | ${i.quantity} ${i.unit} @ ${fmt(i.unit_price)} | Tax: ${fmt(i.cgst_amount + i.sgst_amount + (i.igst_amount ?? 0))}`
    ),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `invoice-${invoice.invoice_number}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function InvoiceParser({ onLimitReached, onResultSaved }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ParsedInvoice | null>(null);
  const [mode, setMode] = useState<"upload" | "text">("upload");
  const [text, setText] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleParse(fn: () => Promise<ParsedInvoice>) {
    const usage = await checkAndIncrementUsage("invoices");
    if (!usage.ok && usage.error === "limit_reached") {
      onLimitReached(usage.plan ?? "free", "Invoice Parser");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await fn();
      setResult(data);
      await saveToHistory(data);
      onResultSaved();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to parse invoice");
    } finally {
      setLoading(false);
    }
  }

  async function parseFile(file: File) {
    await handleParse(async () => {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch(`${API_BASE}/parse-invoice/upload`, { method: "POST", body: form });
      if (!res.ok) throw new Error(await res.text());
      return res.json();
    });
  }

  async function parseText() {
    if (!text.trim()) return;
    await handleParse(async () => {
      const res = await fetch(`${API_BASE}/parse-invoice/text`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) throw new Error(await res.text());
      return res.json();
    });
  }

  return (
    <div className="p-8">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-slate-900">Invoice Parser</h2>
        <p className="text-sm text-slate-500 mt-1">Upload a GST invoice or paste raw text to extract all tax fields.</p>
      </div>

      <div className="mb-6 flex gap-2">
        {(["upload", "text"] as const).map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              mode === m ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {m === "upload" ? "Upload file" : "Paste text"}
          </button>
        ))}
      </div>

      {mode === "upload" ? (
        <div
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const file = e.dataTransfer.files[0];
            if (file) parseFile(file);
          }}
          className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-12 text-center hover:border-blue-400 hover:bg-blue-50 transition-colors"
        >
          <Upload className="mb-3 h-10 w-10 text-slate-400" />
          <p className="font-semibold text-slate-700">Drop invoice here or click to browse</p>
          <p className="mt-1 text-sm text-slate-500">PDF, PNG, JPG, or TXT — up to 10MB</p>
          <input
            ref={fileRef}
            type="file"
            className="hidden"
            accept=".pdf,.png,.jpg,.jpeg,.txt"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) parseFile(file);
            }}
          />
        </div>
      ) : (
        <div className="space-y-3">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste invoice text here..."
            rows={8}
            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
          <button
            onClick={parseText}
            disabled={loading || !text.trim()}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
            Parse invoice
          </button>
        </div>
      )}

      {loading && (
        <div className="mt-6 flex items-center gap-3 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-700">
          <Loader2 className="h-4 w-4 animate-spin" />
          Analysing invoice...
        </div>
      )}

      {error && (
        <div className="mt-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
          {error}
        </div>
      )}

      {result && (
        <InvoiceResult
          data={result}
          onDownload={() => downloadTxt(result)}
          onDownloadPDF={() => downloadInvoicePDF(result)}
        />
      )}
    </div>
  );
}

function InvoiceResult({ data, onDownload, onDownloadPDF }: { data: ParsedInvoice; onDownload: () => void; onDownloadPDF: () => void }) {
  return (
    <div className="mt-8 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-green-700">
          <CheckCircle className="h-5 w-5" />
          <span className="font-semibold">Invoice parsed — {pct(data.confidence)} confidence</span>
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

      <div className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-5 md:grid-cols-3">
        {[
          { label: "Invoice No.", value: data.invoice_number },
          { label: "Date", value: data.invoice_date },
          { label: "Supply Type", value: data.supply_type },
          { label: "Supplier", value: data.supplier_name },
          { label: "Supplier GSTIN", value: data.supplier_gstin },
          { label: "Place of Supply", value: data.place_of_supply },
          { label: "Buyer", value: data.buyer_name },
          { label: "Buyer GSTIN", value: data.buyer_gstin },
          { label: "Reverse Charge", value: data.reverse_charge ? "Yes" : "No" },
        ].map((f) => (
          <div key={f.label}>
            <div className="text-xs text-slate-500">{f.label}</div>
            <div className="mt-0.5 text-sm font-semibold text-slate-900">{f.value}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Taxable Value", value: fmt(data.taxable_value), color: "bg-slate-50 border-slate-200" },
          { label: "CGST", value: fmt(data.cgst_amount), color: "bg-blue-50 border-blue-200" },
          { label: "SGST / IGST", value: fmt(data.sgst_amount + data.igst_amount), color: "bg-blue-50 border-blue-200" },
          { label: "Total Invoice", value: fmt(data.total_amount), color: "bg-green-50 border-green-200" },
        ].map((s) => (
          <div key={s.label} className={`rounded-xl border p-4 ${s.color}`}>
            <div className="text-xs text-slate-500">{s.label}</div>
            <div className="mt-1 text-lg font-bold text-slate-900">{s.value}</div>
          </div>
        ))}
      </div>

      <div>
        <h3 className="mb-3 text-sm font-semibold text-slate-700">Line Items</h3>
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                {["Description", "HSN", "Qty", "Unit Price", "Taxable", "GST"].map((h) => (
                  <th key={h} className="px-4 py-2.5 text-left text-xs font-semibold text-slate-600">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.line_items.map((item, i) => (
                <tr key={i} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 font-medium text-slate-900">{item.description}</td>
                  <td className="px-4 py-2.5 text-slate-600">{item.hsn_code}</td>
                  <td className="px-4 py-2.5 text-slate-600">{item.quantity} {item.unit}</td>
                  <td className="px-4 py-2.5 text-slate-600">{fmt(item.unit_price)}</td>
                  <td className="px-4 py-2.5 text-slate-900">{fmt(item.taxable_value)}</td>
                  <td className="px-4 py-2.5 text-slate-900">{fmt(item.cgst_amount + item.sgst_amount + (item.igst_amount ?? 0))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
