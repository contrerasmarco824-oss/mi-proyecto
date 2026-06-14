/*
  # Create bank_accounts table

  1. New Tables
    - `bank_accounts`
      - `id` (uuid, primary key)
      - `bank_name` (text) — name of the bank
      - `account_number` (text) — bank account number
      - `cedula` (text) — ID / tax document of the holder
      - `holder_name` (text) — full name of the account holder
      - `created_at`, `updated_at` (timestamptz)
  2. Security
    - Enable RLS
    - All access allowed for both anon and authenticated (matches existing pattern in this app; write restriction is enforced client-side via the admin role gate).
*/

CREATE TABLE IF NOT EXISTS bank_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bank_name text NOT NULL DEFAULT '',
  account_number text NOT NULL DEFAULT '',
  cedula text NOT NULL DEFAULT '',
  holder_name text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE bank_accounts ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'bank_accounts' AND policyname = 'bank_accounts_select_all') THEN
    CREATE POLICY "bank_accounts_select_all" ON bank_accounts FOR SELECT TO anon, authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'bank_accounts' AND policyname = 'bank_accounts_insert_all') THEN
    CREATE POLICY "bank_accounts_insert_all" ON bank_accounts FOR INSERT TO anon, authenticated WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'bank_accounts' AND policyname = 'bank_accounts_update_all') THEN
    CREATE POLICY "bank_accounts_update_all" ON bank_accounts FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'bank_accounts' AND policyname = 'bank_accounts_delete_all') THEN
    CREATE POLICY "bank_accounts_delete_all" ON bank_accounts FOR DELETE TO anon, authenticated USING (true);
  END IF;
END $$;
