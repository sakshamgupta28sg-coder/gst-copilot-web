"use client";

import { useState } from "react";
import { RefreshCcw, CheckCircle, Info } from "lucide-react";

const fmt = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

const pct = (n: number) => `${n.toFixed(2)}%`;

type Rule42Result = {
  d1: number;
  d2: number;
  totalReverse: number;
  eligibleITC: number;
  exemptRatio: number;
};

type Rule43Result = {
  monthlyReversal: number;
  annualReversal: number;
  eligibleMonthly: number;
};

function calcRule42(c3: number, exemptTurnover: number, totalTurnover: number): Rule42Result {
  const exemptRatio = totalTurnover > 0 ? exemptTurnover / totalTurnover : 0;
  const d1 = exemptRatio * c3;
  const d2 = 0.05 * c3;
  const totalReverse = d1 + d2;
  const eligibleITC = Math.max(0, c3 - totalReverse);
  return { d1, d2, totalReverse, eligibleITC, exemptRatio };
}

function calcRule43(totalITC: number, exemptTurnover: number, totalTurnover: number): Rule43Result {
  const monthlyITC = totalITC / 60;
  const exemptRatio = totalTurnover > 0 ? exemptTurnover / totalTurnover : 0;
  const monthlyReversal = exemptRatio * monthlyITC;
  const annualReversal = monthlyReversal * 12;
  const eligibleMonthly = monthlyITC - monthlyReversal;
  return { monthlyReversal, annualReversal, eligibleMonthly };
}

export default function ITCReversal() {
  const [rule, setRule] = useState<"42" | "43">("42");

  // Rule 42 inputs
  const [commonITC, setCommonITC] = useState(100000);
  const [exemptTurnover, setExemptTurnover] = useState(500000);
  const [totalTurnover, setTotalTurnover] = useState(2000000);

  // Rule 43 inputs
  const [capitalGoodsITC, setCapitalGoodsITC] = useState(300000);
  const [cgExemptTurnover, setCgExemptTurnover] = useState(500000);
  const [cgTotalTurnover, setCgTotalTurnover] = useState(2000000);

  const r42 = calcRule42(commonITC, exemptTurnover, totalTurnover);
  const r43 = calcRule43(capitalGoodsITC, cgExemptTurnover, cgTotalTurnover);

  return (
    <div className="p-8">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-slate-900">ITC Reversal Calculator</h2>
        <p className="text-sm text-slate-500 mt-1">
          Calculate ITC reversal for mixed supply businesses under Rule 42 (inputs/services) and Rule 43 (capital goods).
        </p>
      </div>

      <div className="mb-6 flex gap-2">
        {([["42", "Rule 42 — Inputs & Services"], ["43", "Rule 43 — Capital Goods"]] as const).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setRule(id)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              rule === id ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {rule === "42" ? (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            {[
              { label: "Common ITC (C3) — cannot attribute to taxable/exempt (₹)", value: commonITC, set: setCommonITC },
              { label: "Exempt Turnover (₹)", value: exemptTurnover, set: setExemptTurnover },
              { label: "Total Turnover (₹)", value: totalTurnover, set: setTotalTurnover },
            ].map(({ label, value, set }) => (
              <div key={label}>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">{label}</label>
                <input
                  type="number"
                  value={value}
                  onChange={(e) => set(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 md:grid-cols-4">
            {[
              { label: "Exempt ratio (T₁/T)", value: pct(r42.exemptRatio * 100), color: "bg-slate-50 border-slate-200" },
              { label: "D1 — Exempt reversal", value: fmt(r42.d1), color: "bg-red-50 border-red-200" },
              { label: "D2 — Non-business (5%)", value: fmt(r42.d2), color: "bg-amber-50 border-amber-200" },
              { label: "Net eligible ITC", value: fmt(r42.eligibleITC), color: "bg-green-50 border-green-200" },
            ].map((s) => (
              <div key={s.label} className={`rounded-xl border p-4 ${s.color}`}>
                <div className="text-xs text-slate-500">{s.label}</div>
                <div className="mt-1 text-lg font-bold text-slate-900">{s.value}</div>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-xs text-blue-700 space-y-1">
            <p><strong>Formula (Rule 42):</strong></p>
            <p>D1 = (Exempt Turnover / Total Turnover) × C3 = {pct(r42.exemptRatio * 100)} × {fmt(commonITC)} = <strong>{fmt(r42.d1)}</strong></p>
            <p>D2 = 5% × C3 = <strong>{fmt(r42.d2)}</strong></p>
            <p>Total reversal = D1 + D2 = <strong>{fmt(r42.totalReverse)}</strong></p>
            <p className="pt-1">Must be reversed in Table 4(B)(2) of GSTR-3B each month.</p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            {[
              { label: "Total ITC on Capital Goods (₹)", value: capitalGoodsITC, set: setCapitalGoodsITC },
              { label: "Exempt Turnover (₹)", value: cgExemptTurnover, set: setCgExemptTurnover },
              { label: "Total Turnover (₹)", value: cgTotalTurnover, set: setCgTotalTurnover },
            ].map(({ label, value, set }) => (
              <div key={label}>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">{label}</label>
                <input
                  type="number"
                  value={value}
                  onChange={(e) => set(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {[
              { label: "Monthly ITC (Total ÷ 60)", value: fmt(capitalGoodsITC / 60), color: "bg-slate-50 border-slate-200" },
              { label: "Monthly reversal", value: fmt(r43.monthlyReversal), color: "bg-red-50 border-red-200" },
              { label: "Eligible monthly ITC", value: fmt(r43.eligibleMonthly), color: "bg-green-50 border-green-200" },
            ].map((s) => (
              <div key={s.label} className={`rounded-xl border p-4 ${s.color}`}>
                <div className="text-xs text-slate-500">{s.label}</div>
                <div className="mt-1 text-lg font-bold text-slate-900">{s.value}</div>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-xs text-blue-700 space-y-1">
            <p><strong>Rule 43 — Capital Goods:</strong> ITC on capital goods used for both taxable and exempt supplies must be reversed proportionately over 60 months (5-year useful life).</p>
            <p>Monthly ITC = {fmt(capitalGoodsITC)} ÷ 60 = <strong>{fmt(capitalGoodsITC / 60)}</strong></p>
            <p>Monthly reversal = {pct((cgExemptTurnover / cgTotalTurnover) * 100)} × {fmt(capitalGoodsITC / 60)} = <strong>{fmt(r43.monthlyReversal)}</strong></p>
            <p className="pt-1">Annual reversal estimate: <strong>{fmt(r43.annualReversal)}</strong></p>
          </div>
        </div>
      )}

      <div className="mt-4 flex items-start gap-2 text-xs text-slate-500">
        <Info className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
        <span>These are estimates. Final reversal must be computed on actual monthly turnover figures and reported in GSTR-3B Table 4(B).</span>
      </div>
    </div>
  );
}
