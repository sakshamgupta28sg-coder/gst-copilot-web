-- Run this in Supabase SQL Editor: https://supabase.com/dashboard/project/_/sql

-- Users table (mirrors Clerk users)
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,                          -- Clerk user ID
  email TEXT UNIQUE NOT NULL,
  plan TEXT NOT NULL DEFAULT 'free',            -- free | sme | ca_starter | ca_pro
  razorpay_subscription_id TEXT,
  invoice_count INTEGER NOT NULL DEFAULT 0,
  reconciliation_count INTEGER NOT NULL DEFAULT 0,
  notice_count INTEGER NOT NULL DEFAULT 0,
  usage_reset_date TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '1 month'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Saved results table
CREATE TABLE IF NOT EXISTS saved_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('invoice', 'reconciliation', 'notice')),
  title TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  output JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for fast history lookup
CREATE INDEX IF NOT EXISTS saved_results_user_id_idx ON saved_results(user_id, created_at DESC);

-- RLS policies
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_results ENABLE ROW LEVEL SECURITY;

-- Service role bypasses RLS (used by API routes with service key)
-- No additional policies needed for server-side operations
