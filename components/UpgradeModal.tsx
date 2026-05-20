"use client";

import { useState } from "react";
import { X, CheckCircle, Loader2, Zap } from "lucide-react";
import { PLANS, type PlanId } from "@/lib/plans";

type Props = {
  currentPlan: PlanId;
  featureBlocked: string;
  onClose: () => void;
};

const PAID_PLANS: PlanId[] = ["sme", "ca_starter", "ca_pro"];

declare global {
  interface Window {
    Razorpay: new (options: Record<string, unknown>) => { open(): void };
  }
}

function loadRazorpay(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function UpgradeModal({ currentPlan, featureBlocked, onClose }: Props) {
  const [loading, setLoading] = useState<PlanId | null>(null);

  async function subscribe(plan: PlanId) {
    setLoading(plan);
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });

      if (!res.ok) throw new Error("Failed to create subscription");
      const { subscriptionId, keyId } = await res.json();

      const loaded = await loadRazorpay();
      if (!loaded) throw new Error("Could not load Razorpay");

      const rzp = new window.Razorpay({
        key: keyId,
        subscription_id: subscriptionId,
        name: "GST Copilot",
        description: `${PLANS[plan].name} Plan — ₹${PLANS[plan].price}/month`,
        prefill: {},
        theme: { color: "#2563eb" },
        handler: () => {
          onClose();
          window.location.reload();
        },
      });
      rzp.open();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Payment failed");
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
      <div className="relative w-full max-w-2xl rounded-2xl bg-white p-8 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 hover:bg-slate-100"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-600">
            <Zap className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">Upgrade your plan</h2>
          <p className="mt-1 text-sm text-slate-500">
            You&apos;ve reached the <strong>{featureBlocked}</strong> limit on the{" "}
            <strong>{PLANS[currentPlan].name}</strong> plan.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {PAID_PLANS.map((planId) => {
            const plan = PLANS[planId];
            const isCurrent = planId === currentPlan;
            const isPopular = planId === "ca_starter";

            return (
              <div
                key={planId}
                className={`relative rounded-xl border p-5 ${
                  isPopular ? "border-blue-500 ring-2 ring-blue-500" : "border-slate-200"
                }`}
              >
                {isPopular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-blue-600 px-3 py-0.5 text-xs font-bold text-white">
                    POPULAR
                  </div>
                )}
                <div className="text-sm font-bold text-slate-900">{plan.name}</div>
                <div className="mt-1 text-2xl font-extrabold text-slate-900">
                  ₹{plan.price.toLocaleString("en-IN")}
                  <span className="text-sm font-normal text-slate-500">/mo</span>
                </div>
                <ul className="mt-3 space-y-1.5 text-xs text-slate-600">
                  <li className="flex items-center gap-1.5">
                    <CheckCircle className="h-3.5 w-3.5 text-green-500" />
                    {plan.invoices === -1 ? "Unlimited" : plan.invoices} invoices/mo
                  </li>
                  <li className="flex items-center gap-1.5">
                    <CheckCircle className="h-3.5 w-3.5 text-green-500" />
                    {plan.reconciliations === -1 ? "Unlimited" : plan.reconciliations} reconciliations
                  </li>
                  <li className="flex items-center gap-1.5">
                    <CheckCircle className="h-3.5 w-3.5 text-green-500" />
                    {plan.notices === -1 ? "Unlimited" : plan.notices} notice replies/mo
                  </li>
                </ul>
                <button
                  onClick={() => subscribe(planId)}
                  disabled={isCurrent || loading !== null}
                  className={`mt-4 w-full rounded-lg py-2 text-sm font-semibold transition-colors ${
                    isCurrent
                      ? "bg-slate-100 text-slate-400 cursor-default"
                      : isPopular
                      ? "bg-blue-600 text-white hover:bg-blue-700"
                      : "bg-slate-900 text-white hover:bg-slate-700"
                  }`}
                >
                  {loading === planId ? (
                    <Loader2 className="mx-auto h-4 w-4 animate-spin" />
                  ) : isCurrent ? (
                    "Current plan"
                  ) : (
                    "Subscribe"
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
