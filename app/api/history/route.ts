import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase-server";
import { AUTH_ENABLED } from "@/lib/auth-config";

// GET /api/history — list saved results for current user
export async function GET() {
  if (!AUTH_ENABLED) return NextResponse.json([]);
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = createServerSupabase();
  const { data, error } = await db
    .from("saved_results")
    .select("id, type, title, summary, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data ?? []);
}

// POST /api/history — save a result
export async function POST(req: NextRequest) {
  if (!AUTH_ENABLED) return NextResponse.json({ id: "demo" });
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { type, title, summary, output } = await req.json();

  const db = createServerSupabase();
  const { data, error } = await db
    .from("saved_results")
    .insert({ user_id: userId, type, title, summary, output })
    .select("id")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ id: data.id });
}

// DELETE /api/history — delete one result
export async function DELETE(req: NextRequest) {
  if (!AUTH_ENABLED) return NextResponse.json({ ok: true });
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const db = createServerSupabase();
  await db.from("saved_results").delete().eq("id", id).eq("user_id", userId);
  return NextResponse.json({ ok: true });
}
