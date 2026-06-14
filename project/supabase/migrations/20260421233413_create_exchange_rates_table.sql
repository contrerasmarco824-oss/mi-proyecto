/*
  # Create exchange_rates table for BCV daily rates

  1. New Tables
    - `exchange_rates`
      - `id` (uuid, PK)
      - `rate_date` (date, unique) - day the rate applies to
      - `usd` (numeric) - Bs per 1 USD
      - `eur` (numeric) - Bs per 1 EUR
      - `cny` (numeric) - Bs per 1 CNY
      - `try_rate` (numeric) - Bs per 1 TRY
      - `rub` (numeric) - Bs per 1 RUB
      - `source` (text) - 'bcv' by default
      - `fetched_at` (timestamptz)
      - `created_at` (timestamptz)

  2. Security
    - RLS enabled
    - Public read (anon + authenticated) so the rates bar is visible without auth
    - Insert/update restricted to service role only (edge function uses service role)
*/

CREATE TABLE IF NOT EXISTS exchange_rates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rate_date date NOT NULL UNIQUE,
  usd numeric NOT NULL DEFAULT 0,
  eur numeric NOT NULL DEFAULT 0,
  cny numeric NOT NULL DEFAULT 0,
  try_rate numeric NOT NULL DEFAULT 0,
  rub numeric NOT NULL DEFAULT 0,
  source text NOT NULL DEFAULT 'bcv',
  fetched_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS exchange_rates_rate_date_idx
  ON exchange_rates(rate_date DESC);

ALTER TABLE exchange_rates ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='exchange_rates' AND policyname='Public read exchange_rates anon') THEN
    CREATE POLICY "Public read exchange_rates anon"
      ON exchange_rates FOR SELECT TO anon USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='exchange_rates' AND policyname='Public read exchange_rates authenticated') THEN
    CREATE POLICY "Public read exchange_rates authenticated"
      ON exchange_rates FOR SELECT TO authenticated USING (true);
  END IF;
END $$;
