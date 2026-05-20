import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase-server";
import { isWithinLimit, PLANS, type FeatureType } from "@/lib/plans";
import { AUTH_ENABLED } from "@/lib/auth-config";

// GET /api/usage — return current user's plan + counts
export async function GET() {
  if (!AUTH_ENABLED) {
    return NextResponse.json({ plan: "ca_pro", invoice_count: 0, reconciliation_count: 0, notice_count: 0 });
  }
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = createServerSupabase();
  const { data: user } = await db
    .from("users")
    .select("plan, invoice_count, reconciliation_count, notice_count, usage_reset_date")
    .eq("id", userId)
    .single();

  if (!user) {
    // Auto-create user record if missing (e.g. webhook delayed)
    const resetDate = new Date();
    resetDate.setMonth(resetDate.getMonth() + 1);
    await db.from("users").upsert({
      id: userId,
      email: "",
      plan: "free",
      invoice_count: 0,
      reconciliation_count: 0,
      notice_count: 0,
      usage_reset_date: resetDate.toISOString(),
    });
    return NextResponse.json({ plan: "free", invoice_count: 0, reconciliation_count: 0, notice_count: 0 });
  }

  // Reset usage if monthly period expired
  if (new Date(user.usage_reset_date) < new Date()) {
    const resetDate = new Date();
    resetDate.setMonth(resetDate.getMonth() + 1);
    await db.from("users").update({
      invoice_count: 0,
      reconciliation_count: 0,
      notice_count: 0,
      usage_reset_date: resetDate.toISOString(),
    }).eq("id", userId);
    user.invoice_count = 0;
    user.reconciliation_count = 0;
    user.notice_count = 0;
  }

  return NextResponse.json(user);
}

// POST /api/usage — check limit then increment
export async function POST(req: NextRequest) {
  if (!AUTH_ENABLED) {
    return NextResponse.json({ ok: true });
  }
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { feature } = (await req.json()) as { feature: FeatureType };

  const db = createServerSupabase();
  const { data: user } = await db
    .from("users")
    .select("plan, invoice_count, reconciliation_count, notice_count")
    .eq("id", userId)
    .single();

  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  const countField = `${feature.replace("reconciliations", "reconciliation").replace("invoices", "invoice").replace("notices", "notice")}_count` as
    | "invoice_count"
    | "reconciliation_count"
    | "notice_count";

  const currentCount = user[countField] as number;

  if (!isWithinLimit(user.plan, feature, currentCount)) {
    const plan = PLANS[user.plan as keyof typeof PLANS];
    const limit = plan[feature];
    return NextResponse.json(
      { error: "limit_reached", plan: user.plan, limit, current: currentCount },
      { status: 403 }
    );
  }

  await db
    .from("users")
    .update({ [countField]: currentCount + 1 })
    .eq("id", userId);

  return NextResponse.json({ ok: true, newCount: currentCount + 1 });
}
