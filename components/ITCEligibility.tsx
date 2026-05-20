"use client";

import { useState } from "react";
import { CheckSquare, XCircle, AlertCircle, ChevronDown } from "lucide-react";

type Category = {
  id: string;
  label: string;
  questions?: { id: string; label: string }[];
  defaultBlocked: boolean;
  section: string;
  exceptions?: string;
};

const CATEGORIES: Category[] = [
  {
    id: "motor_vehicle",
    label: "Motor vehicle / aircraft / vessel",
    defaultBlocked: true,
    section: "Section 17(5)(a)",
    questions: [
      { id: "gt13seats", label: "Vehicle capacity > 13 passengers (including driver)" },
      { id: "goods_transport", label: "Used for transportation of goods" },
      { id: "further_supply", label: "For further supply of the same vehicle (dealer)" },
      { id: "driving_school", label: "Used for imparting driving training" },
    ],
    exceptions: "ITC allowed if capacity > 13 seats, used for goods transport, further supply, or driving school.",
  },
  {
    id: "food",
    label: "Food, beverages, outdoor catering, beauty treatment, health services, cosmetic surgery",
    defaultBlocked: true,
    section: "Section 17(5)(b)(i)/(ii)",
    questions: [
      { id: "same_taxable", label: "Used for making same category of outward taxable supply (e.g. hotel, caterer)" },
      { id: "obligatory", label: "Provided as an obligatory requirement under any law for employees' benefit" },
    ],
    exceptions: "ITC allowed if used for same taxable outward supply or mandated by law.",
  },
  {
    id: "club",
    label: "Club membership / health & fitness centre",
    defaultBlocked: true,
    section: "Section 17(5)(b)(iii)",
    questions: [],
    exceptions: "No exceptions — ITC always blocked.",
  },
  {
    id: "travel",
    label: "Travel benefits to employees (LTA / home travel concession)",
    defaultBlocked: true,
    section: "Section 17(5)(b)(iv)",
    questions: [
      { id: "obligatory_law", label: "Provided as an obligatory requirement under any law" },
    ],
    exceptions: "ITC allowed only if mandated by law (e.g. some state shop acts).",
  },
  {
    id: "works_contract",
    label: "Works contract for construction of immovable property",
    defaultBlocked: true,
    section: "Section 17(5)(c)",
    questions: [
      { id: "plant_machinery", label: "For plant & machinery (not building/civil structure)" },
      { id: "further_supply_wc", label: "Used for further supply of works contract service (sub-contractor)" },
    ],
    exceptions: "ITC allowed for plant & machinery or when used for further supply of works contract.",
  },
  {
    id: "immovable_construction",
    label: "Goods/services for own construction of immovable property",
    defaultBlocked: true,
    section: "Section 17(5)(d)",
    questions: [
      { id: "pm_own", label: "For plant & machinery (not building or civil structure)" },
    ],
    exceptions: "ITC allowed for plant & machinery.",
  },
  {
    id: "personal",
    label: "Goods or services for personal use / non-business use",
    defaultBlocked: true,
    section: "Section 17(5)(g)",
    questions: [
      { id: "business_purpose", label: "Used exclusively for furtherance of business" },
    ],
    exceptions: "ITC allowed when used solely for business purpose.",
  },
  {
    id: "lost_goods",
    label: "Goods lost, stolen, destroyed, written off, or given as free samples",
    defaultBlocked: true,
    section: "Section 17(5)(h)",
    questions: [],
    exceptions: "No exceptions — ITC always blocked/reversible.",
  },
  {
    id: "composition",
    label: "Purchases from composition scheme dealers",
    defaultBlocked: true,
    section: "Section 10(4)",
    questions: [],
    exceptions: "Composition dealers don't charge GST — no ITC available.",
  },
  {
    id: "other_business",
    label: "Regular business expenses (rent, utilities, professional fees, etc.)",
    defaultBlocked: false,
    section: "Section 16(1)",
    questions: [
      { id: "tax_invoice", label: "Tax invoice received from registered supplier" },
      { id: "received_goods", label: "Goods/services actually received" },
      { id: "tax_paid", label: "Tax has been paid to government by supplier (visible in GSTR-2B)" },
      { id: "return_filed", label: "Your own GST return has been filed (Section 16(4) limit)" },
    ],
    exceptions: "All 4 conditions under Section 16(2) must be satisfied to claim ITC.",
  },
];

type Answer = Record<string, boolean>;

function evaluate(cat: Category, answers: Answer): "eligible" | "blocked" | "conditional" {
  if (!cat.defaultBlocked) {
    // Regular business expenses — check Section 16(2) conditions
    const allYes = (cat.questions ?? []).every((q) => answers[q.id]);
    return allYes ? "eligible" : "conditional";
  }
  // Blocked categories — check if any exception applies
  const anyException = (cat.questions ?? []).some((q) => answers[q.id]);
  return anyException ? "eligible" : "blocked";
}

export default function ITCEligibility() {
  const [categoryId, setCategoryId] = useState(CATEGORIES[0].id);
  const [answers, setAnswers] = useState<Answer>({});
  const [result, setResult] = useState<"eligible" | "blocked" | "conditional" | null>(null);

  const cat = CATEGORIES.find((c) => c.id === categoryId)!;

  function check() {
    setResult(evaluate(cat, answers));
  }

  function changeCategory(id: string) {
    setCategoryId(id);
    setAnswers({});
    setResult(null);
  }

  return (
    <div className="p-8">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-slate-900">ITC Eligibility Checker</h2>
        <p className="text-sm text-slate-500 mt-1">
          Check if Input Tax Credit is claimable under Section 17(5) of the CGST Act.
        </p>
      </div>

      <div className="space-y-5">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">Category of Expense</label>
          <div className="relative">
            <select
              value={categoryId}
              onChange={(e) => changeCategory(e.target.value)}
              className="w-full appearance-none rounded-lg border border-slate-200 px-3 py-2.5 pr-8 text-sm text-slate-900 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-3 h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-1 text-xs text-slate-400">{cat.section}</p>
        </div>

        {(cat.questions ?? []).length > 0 && (
          <div className="space-y-3">
            <p className="text-sm font-medium text-slate-700">Answer the following:</p>
            {cat.questions!.map((q) => (
              <label key={q.id} className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 hover:bg-slate-100 transition-colors">
                <input
                  type="checkbox"
                  checked={!!answers[q.id]}
                  onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.checked })}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600"
                />
                <span className="text-sm text-slate-700">{q.label}</span>
              </label>
            ))}
          </div>
        )}

        <button
          onClick={check}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
        >
          <CheckSquare className="h-4 w-4" />
          Check eligibility
        </button>
      </div>

      {result && (
        <div className="mt-8 space-y-3">
          {result === "eligible" && (
            <div className="flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4">
              <CheckSquare className="mt-0.5 h-5 w-5 flex-shrink-0 text-green-600" />
              <div>
                <p className="font-semibold text-green-800">ITC is claimable</p>
                <p className="mt-0.5 text-sm text-green-700">{cat.exceptions}</p>
              </div>
            </div>
          )}
          {result === "blocked" && (
            <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
              <XCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-600" />
              <div>
                <p className="font-semibold text-red-800">ITC is blocked — cannot be claimed</p>
                <p className="mt-0.5 text-sm text-red-700">{cat.section} of CGST Act, 2017. {cat.exceptions}</p>
              </div>
            </div>
          )}
          {result === "conditional" && (
            <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
              <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-600" />
              <div>
                <p className="font-semibold text-amber-800">ITC may not be claimable — conditions not fully met</p>
                <p className="mt-0.5 text-sm text-amber-700">
                  All conditions under {cat.section} must be satisfied. {cat.exceptions}
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
