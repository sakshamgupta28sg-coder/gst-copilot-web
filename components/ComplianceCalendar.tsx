"use client";

import { useState } from "react";
import { Calendar, AlertCircle } from "lucide-react";

type Frequency = "monthly" | "quarterly";
type Slab = "lt15" | "lt5" | "gt5";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const QUARTER_END_MONTHS = [2, 5, 8, 11]; // March, June, Sep, Dec (0-indexed)

function getGSTR1DueDate(year: number, month: number, freq: Frequency): string {
  // month is 0-indexed filing month (period month)
  if (freq === "monthly") {
    // GSTR-1 due on 11th of following month
    const due = new Date(year, month + 1, 11);
    return `11 ${MONTHS[due.getMonth()]} ${due.getFullYear()}`;
  } else {
    // QRMP: due on 13th of month following quarter end
    if (QUARTER_END_MONTHS.includes(month)) {
      const due = new Date(year, month + 1, 13);
      return `13 ${MONTHS[due.getMonth()]} ${due.getFullYear()}`;
    }
    // IFF for first two months of quarter: 13th of following month
    const due = new Date(year, month + 1, 13);
    return `13 ${MONTHS[due.getMonth()]} ${due.getFullYear()} (IFF)`;
  }
}

function getGSTR3BDueDate(year: number, month: number, freq: Frequency, slab: Slab): string {
  if (freq === "monthly") {
    const day = slab === "gt5" ? 20 : 22;
    const due = new Date(year, month + 1, day);
    return `${day} ${MONTHS[due.getMonth()]} ${due.getFullYear()}`;
  } else {
    // QRMP: only at quarter end
    if (QUARTER_END_MONTHS.includes(month)) {
      const due = new Date(year, month + 1, 22);
      return `22 ${MONTHS[due.getMonth()]} ${due.getFullYear()}`;
    }
    return "—";
  }
}

type DueRow = {
  period: string;
  gstr1: string;
  gstr3b: string;
  highlight: boolean;
};

function generateRows(freq: Frequency, slab: Slab): DueRow[] {
  const rows: DueRow[] = [];
  const today = new Date();
  const startMonth = today.getMonth();
  const startYear = today.getFullYear();

  for (let i = 0; i < 6; i++) {
    const m = (startMonth + i) % 12;
    const y = startYear + Math.floor((startMonth + i) / 12);
    const period = `${MONTHS[m]} ${y}`;

    // Due dates are in the following month
    const dueMonth = (m + 1) % 12;
    const dueYear = y + (m === 11 ? 1 : 0);
    const gstr1Due = new Date(dueYear, dueMonth, freq === "monthly" ? 11 : 13);
    const isOverdue = gstr1Due < today;

    rows.push({
      period,
      gstr1: getGSTR1DueDate(y, m, freq),
      gstr3b: getGSTR3BDueDate(y, m, freq, slab),
      highlight: isOverdue,
    });
  }
  return rows;
}

const ANNUAL_DEADLINES = [
  { return: "GSTR-9 (Annual)", due: "31 Dec 2024", note: "FY 2023-24 • Optional if turnover < ₹2 Cr" },
  { return: "GSTR-9C (Reconciliation)", due: "31 Dec 2024", note: "FY 2023-24 • Required if turnover > ₹5 Cr" },
  { return: "GSTR-4 (Composition)", due: "30 Apr 2025", note: "FY 2024-25 annual return" },
];

export default function ComplianceCalendar() {
  const [freq, setFreq] = useState<Frequency>("monthly");
  const [slab, setSlab] = useState<Slab>("lt5");
  const rows = generateRows(freq, slab);

  return (
    <div className="p-8">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-slate-900">GST Compliance Calendar</h2>
        <p className="text-sm text-slate-500 mt-1">
          Due dates for GSTR-1 and GSTR-3B based on your filing frequency.
        </p>
      </div>

      <div className="mb-6 flex flex-wrap gap-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">Filing Frequency</label>
          <div className="flex gap-2">
            {([["monthly", "Monthly"], ["quarterly", "Quarterly (QRMP)"]] as const).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setFreq(id)}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                  freq === id ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">Annual Turnover</label>
          <div className="flex gap-2">
            {([["lt15", "< ₹1.5 Cr"], ["lt5", "₹1.5–5 Cr"], ["gt5", "> ₹5 Cr"]] as const).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setSlab(id)}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                  slab === id ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Monthly due dates table */}
      <div className="mb-6 overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full text-sm">
          <thead className="bg-slate-50">
            <tr>
              {["Period", "GSTR-1 Due", "GSTR-3B Due"].map((h) => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-600">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={r.period} className={r.highlight ? "bg-red-50" : "hover:bg-slate-50"}>
                <td className="px-4 py-3 font-medium text-slate-900">
                  {r.period}
                  {r.highlight && (
                    <span className="ml-2 rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-600">OVERDUE</span>
                  )}
                </td>
                <td className="px-4 py-3 text-slate-700">{r.gstr1}</td>
                <td className="px-4 py-3 text-slate-700">{r.gstr3b}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Annual deadlines */}
      <div>
        <h3 className="mb-3 text-sm font-semibold text-slate-700 flex items-center gap-2">
          <Calendar className="h-4 w-4 text-slate-500" />
          Annual Returns
        </h3>
        <div className="space-y-2">
          {ANNUAL_DEADLINES.map((d) => (
            <div key={d.return} className="flex items-start justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <div>
                <div className="text-sm font-semibold text-slate-900">{d.return}</div>
                <div className="text-xs text-slate-500 mt-0.5">{d.note}</div>
              </div>
              <div className="text-sm font-semibold text-red-600 shrink-0 ml-4">{d.due}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-6 flex items-start gap-2 rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-xs text-amber-700">
        <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
        <span>
          Due dates for state-wise staggered filers (Cat. A/B) may differ by 2 days. QRMP filers use IFF for months 1 &amp; 2 of each quarter.
          Always verify on the GSTN portal for the latest notifications.
        </span>
      </div>
    </div>
  );
}
