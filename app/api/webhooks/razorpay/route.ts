import crypto from "crypto";
import { createServerSupabase } from "@/lib/supabase-server";

// Razorpay subscription plan → our plan mapping
const PLAN_MAP: Record<string, string> = {
  [process.env.RAZORPAY_PLAN_ID_SME ?? ""]: "sme",
  [process.env.RAZORPAY_PLAN_ID_CA_STARTER ?? ""]: "ca_starter",
  [process.env.RAZORPAY_PLAN_ID_CA_PRO ?? ""]: "ca_pro",
};

export async function POST(req: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return new Response("Not configured", { status: 500 });

  const body = await req.text();
  const signature = req.headers.get("x-razorpay-signature") ?? "";

  const expected = crypto
    .createHmac("sha256", secret)
    .update(body)
    .digest("hex");

  if (expected !== signature) {
    return new Response("Invalid signature", { status: 400 });
  }

  const event = JSON.parse(body);
  const db = createServerSupabase();

  if (event.event === "subscription.activated") {
    const sub = event.payload.subscription.entity;
    const userId = sub.notes?.clerk_user_id;
    const plan = PLAN_MAP[sub.plan_id];

    if (userId && plan) {
      const resetDate = new Date();
      resetDate.setMonth(resetDate.getMonth() + 1);

      await db
        .from("users")
        .update({
          plan,
          razorpay_subscription_id: sub.id,
          invoice_count: 0,
          reconciliation_count: 0,
          notice_count: 0,
          usage_reset_date: resetDate.toISOString(),
        })
        .eq("id", userId);
    }
  }

  if (event.event === "subscription.cancelled" || event.event === "subscription.expired") {
    const sub = event.payload.subscription.entity;
    const userId = sub.notes?.clerk_user_id;

    if (userId) {
      await db
        .from("users")
        .update({ plan: "free", razorpay_subscription_id: null })
        .eq("id", userId);
    }
  }

  return new Response("OK", { status: 200 });
}
