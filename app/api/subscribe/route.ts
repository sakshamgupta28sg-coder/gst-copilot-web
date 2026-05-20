import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import Razorpay from "razorpay";

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID!,
  key_secret: process.env.RAZORPAY_KEY_SECRET!,
});

const PLAN_IDS: Record<string, string | undefined> = {
  sme: process.env.RAZORPAY_PLAN_ID_SME,
  ca_starter: process.env.RAZORPAY_PLAN_ID_CA_STARTER,
  ca_pro: process.env.RAZORPAY_PLAN_ID_CA_PRO,
};

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { plan } = await req.json();
  const planId = PLAN_IDS[plan];

  if (!planId) {
    return NextResponse.json({ error: "Invalid plan" }, { status: 400 });
  }

  const subscription = await razorpay.subscriptions.create({
    plan_id: planId,
    total_count: 12, // 12 months
    quantity: 1,
    notes: { clerk_user_id: userId },
  });

  return NextResponse.json({
    subscriptionId: subscription.id,
    keyId: process.env.RAZORPAY_KEY_ID,
  });
}
