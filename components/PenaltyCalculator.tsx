"use client";

import { useState } from "react";
import { AlertTriangle, Calculator, CheckCircle } from "lucide-react";

type ReturnType = "gstr1" | "gstr3b" | "gstr9";
type Slab = "lt15" | "lt5" | "gt5";

const RETURNS = {
  gstr1: { label: "GSTR-1", dailyFee: 200, dailyNil: 20, maxFee: { lt15: 10000, lt5: 10000, gt5: 10000 } },
  gstr3b: { label: "GSTR-3B", dailyFee: 50, dailyNil: 20, maxFee: { lt15: 2000, lt5: 5000, gt5: 10000 } },
  gstr9: { label: "GSTR-9 (Annual)", dailyFee: 200, dailyNil: 200, maxFee: { lt15: 10000, lt5: 10000, gt5: 25000 } },
};

const SLABS: { id: Slab; label: string }[] = [
  { id: "lt15", label: "< ₹1.5 Crore" },
  { id: "lt5", label: "₹1.5 – 5 Crore" },
  { id: "gt5", label: "> ₹5 Crore" },
];

const fmt = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

function daysBetween(from: string, to: string): number {
  const a = new Date(from).getTime();
  const b = new Date(to).getTime();
  return Math.max(0, Math.floor((b - a) / 86400000));
}

type Result = {
  days: number;
  lateFee: number;
  cgstFee: number;
  sgstFee: number;
  interest: number;
  total: number;
};

export default function PenaltyCalculator() {
  const [returnType, setReturnType] = useState<ReturnType>("gstr3b");
  const [slab, setSlab] = useState<Slab>("lt5");
  const [dueDate, setDueDate] = useState("2024-11-20");
  const [filingDate, setFilingDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [isNil, setIsNil] = useState(false);
  const [taxAmount, setTaxAmount] = useState(50000);
  const [result, setResult] = useState<Result | null>(null);

  function calculate() {
    const days = daysBetween(dueDate, filingDate);
    const r = RETURNS[returnType];
    const dailyRate = isNil ? r.dailyNil : r.dailyFee;
    const raw = days * dailyRate;
    const max = r.maxFee[slab];
    const lateFee = Math.min(raw, max);
    const cgstFee = Math.round(lateFee / 2);
    const sgstFee = lateFee - cgstFee;
    const interest = returnType === "gstr3b" ? Math.round((taxAmount * 0.18 * days) / 365) : 0;
    setResult({ days, lateFee, cgstFee, sgstFee, interest, total: lateFee + interest });
  }

  return (
    <div className="p-8">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-slate-900">Penalty & Interest Calculator</h2>
        <p className="text-sm text-slate-500 mt-1">
          Calculate GST late fees and interest for delayed filings.
        </p>
      </div>

      <div className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Return Type</label>
            <select
              value={returnType}
              onChange={(e) => setReturnType(e.target.value as ReturnType)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              {Object.entries(RETURNS).map(([id, r]) => (
                <option key={id} value={id}>{r.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Annual Turnover</label>
            <select
              value={slab}
              onChange={(e) => setSlab(e.target.value as Slab)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              {SLABS.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Due Date</label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Actual Filing Date</label>
            <input
              type="date"
              value={filingDate}
              onChange={(e) => setFilingDate(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>
          {returnType === "gstr3b" && (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Tax Liability (₹)</label>
              <input
                type="number"
                value={taxAmount}
                onChange={(e) => setTaxAmount(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
          )}
          <div className="flex items-center gap-3 pt-6">
            <input
              id="nil"
              type="checkbox"
              checked={isNil}
              onChange={(e) => setIsNil(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-600"
            />
            <label htmlFor="nil" className="text-sm font-medium text-slate-700">NIL return (no transactions)</label>
          </div>
        </div>

        <button
          onClick={calculate}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
        >
          <Calculator className="h-4 w-4" />
          Calculate penalty
        </button>
      </div>

      {result && (
        <div className="mt-8 space-y-4">
          <div className="flex items-center gap-2 text-slate-700">
            <CheckCircle className="h-5 w-5 text-green-600" />
            <span className="font-semibold">Penalty breakdown — {result.days} days delayed</span>
          </div>

          {result.days === 0 ? (
            <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-medium text-green-700">
              Filed on or before due date — no late fee or interest applies.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "CGST Late Fee", value: fmt(result.cgstFee), color: "bg-amber-50 border-amber-200" },
                { label: "SGST Late Fee", value: fmt(result.sgstFee), color: "bg-amber-50 border-amber-200" },
                { label: "Interest @18%", value: fmt(result.interest), color: "bg-red-50 border-red-200" },
                { label: "Total Liability", value: fmt(result.total), color: "bg-slate-900 border-slate-900 text-white" },
              ].map((s) => (
                <div key={s.label} className={`rounded-xl border p-4 ${s.color}`}>
                  <div className={`text-xs ${s.color.includes("slate-900") ? "text-slate-400" : "text-slate-500"}`}>{s.label}</div>
                  <div className={`mt-1 text-xl font-bold ${s.color.includes("slate-900") ? "text-white" : "text-slate-900"}`}>{s.value}</div>
                </div>
              ))}
            </div>
          )}

          <div className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-xs text-blue-700 space-y-1">
            <p><strong>Late fee rate:</strong> {isNil ? "₹20/day (NIL return)" : `₹${RETURNS[returnType].dailyFee}/day`} • <strong>Cap:</strong> {fmt(RETURNS[returnType].maxFee[slab])}</p>
            {returnType === "gstr3b" && <p><strong>Interest:</strong> 18% p.a. on ₹{taxAmount.toLocaleString("en-IN")} tax for {result.days} days</p>}
            <p>Section 47 of CGST Act, 2017 • Rule 68 of CGST Rules</p>
          </div>
        </div>
      )}
    </div>
  );
}
