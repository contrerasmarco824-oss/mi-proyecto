/*
  # Create clients table

  1. New Tables
    - `clients`
      - `id` (uuid, primary key)
      - `name` (text) - full name of the client
      - `cedula` (text, unique) - national ID number
      - `phone` (text) - mobile phone number
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on clients table
    - Full access for anon and authenticated roles (same pattern as other tables)

  3. Notes
    - cedula is unique to avoid duplicate clients
    - Trigger auto-updates updated_at on modification
*/

CREATE TABLE IF NOT EXISTS clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL DEFAULT '',
  cedula text UNIQUE NOT NULL,
  phone text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE OR REPLACE FUNCTION update_clients_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS clients_updated_at ON clients;
CREATE TRIGGER clients_updated_at
  BEFORE UPDATE ON clients
  FOR EACH ROW EXECUTE FUNCTION update_clients_updated_at();

ALTER TABLE clients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow select clients for anon"
  ON clients FOR SELECT TO anon USING (true);

CREATE POLICY "Allow insert clients for anon"
  ON clients FOR INSERT TO anon WITH CHECK (true);

CREATE POLICY "Allow update clients for anon"
  ON clients FOR UPDATE TO anon USING (true) WITH CHECK (true);

CREATE POLICY "Allow delete clients for anon"
  ON clients FOR DELETE TO anon USING (true);

CREATE POLICY "Allow select clients for authenticated"
  ON clients FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow insert clients for authenticated"
  ON clients FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Allow update clients for authenticated"
  ON clients FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Allow delete clients for authenticated"
  ON clients FOR DELETE TO authenticated USING (true);

CREATE INDEX IF NOT EXISTS clients_cedula_idx ON clients(cedula);
CREATE INDEX IF NOT EXISTS clients_name_idx ON clients(name);
