import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type UserRecord = {
  id: string; // Clerk user ID
  email: string;
  plan: "free" | "sme" | "ca_starter" | "ca_pro";
  razorpay_subscription_id: string | null;
  invoice_count: number;
  reconciliation_count: number;
  notice_count: number;
  usage_reset_date: string;
  created_at: string;
};

export type SavedResult = {
  id: string;
  user_id: string;
  type: "invoice" | "reconciliation" | "notice";
  title: string;
  summary: string;
  output: Record<string, unknown>;
  created_at: string;
};
