export type PlanId = "free" | "sme" | "ca_starter" | "ca_pro";

export const PLANS: Record<
  PlanId,
  {
    name: string;
    price: number;
    invoices: number;
    reconciliations: number;
    notices: number;
    razorpayPlanEnvKey?: string;
  }
> = {
  free: {
    name: "Free",
    price: 0,
    invoices: 5,
    reconciliations: 3,
    notices: 2,
  },
  sme: {
    name: "SME",
    price: 999,
    invoices: 50,
    reconciliations: -1, // unlimited
    notices: 5,
    razorpayPlanEnvKey: "RAZORPAY_PLAN_ID_SME",
  },
  ca_starter: {
    name: "CA Starter",
    price: 2499,
    invoices: 500,
    reconciliations: -1,
    notices: 25,
    razorpayPlanEnvKey: "RAZORPAY_PLAN_ID_CA_STARTER",
  },
  ca_pro: {
    name: "CA Pro",
    price: 5999,
    invoices: -1,
    reconciliations: -1,
    notices: -1,
    razorpayPlanEnvKey: "RAZORPAY_PLAN_ID_CA_PRO",
  },
};

export type FeatureType = "invoices" | "reconciliations" | "notices";

export function isWithinLimit(
  plan: PlanId,
  feature: FeatureType,
  currentCount: number
): boolean {
  const limit = PLANS[plan][feature];
  if (limit === -1) return true; // unlimited
  return currentCount < limit;
}
