"use client";

import { useEffect, useState } from "react";
import { PLANS, type PlanId } from "@/lib/plans";
import { Zap } from "lucide-react";

type Usage = {
  plan: PlanId;
  invoice_count: number;
  reconciliation_count: number;
  notice_count: number;
};

type Props = {
  onUpgradeClick: () => void;
  refreshKey?: number;
};

export default function UsageBadge({ onUpgradeClick, refreshKey }: Props) {
  const [usage, setUsage] = useState<Usage | null>(null);

  useEffect(() => {
    fetch("/api/usage")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { if (data?.plan) setUsage(data); })
      .catch(() => {});
  }, [refreshKey]);

  if (!usage) return null;

  const plan = PLANS[usage.plan];
  const isPaid = usage.plan !== "free";

  const invoiceLabel =
    plan.invoices === -1
      ? `∞ invoices`
      : `${usage.invoice_count}/${plan.invoices} invoices`;

  return (
    <div className="flex items-center gap-3">
      <div className="hidden items-center gap-1.5 text-xs text-slate-500 sm:flex">
        <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 font-medium">
          {plan.name}
        </span>
        <span>{invoiceLabel} this month</span>
      </div>
      {!isPaid && (
        <button
          onClick={onUpgradeClick}
          className="flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-600 transition-colors"
        >
          <Zap className="h-3 w-3" />
          Upgrade
        </button>
      )}
    </div>
  );
}
