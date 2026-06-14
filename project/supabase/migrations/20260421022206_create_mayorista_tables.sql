/*
  # Create Mayorista (Wholesale) System Tables

  This migration creates a completely independent inventory and sales system
  for wholesale (mayorista) clients. It mirrors the main system tables but
  with a mayorista_ prefix.

  1. New Tables
    - `mayorista_clients` — wholesale clients (name + phone, no cedula)
    - `mayorista_products` — independent product catalog for wholesale
    - `mayorista_movements` — stock in/out/return movements for wholesale inventory
    - `mayorista_sales` — wholesale sale records with seller tracking
    - `mayorista_sale_items` — line items per wholesale sale

  2. Security
    - RLS enabled on all tables
    - Anon and authenticated users have full access (same policy as existing tables)
*/

-- Wholesale clients (name + phone, no cedula)
CREATE TABLE IF NOT EXISTS mayorista_clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE mayorista_clients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "mayorista_clients anon select"
  ON mayorista_clients FOR SELECT TO anon USING (true);
CREATE POLICY "mayorista_clients anon insert"
  ON mayorista_clients FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "mayorista_clients anon update"
  ON mayorista_clients FOR UPDATE TO anon USING (true) WITH CHECK (true);
CREATE POLICY "mayorista_clients anon delete"
  ON mayorista_clients FOR DELETE TO anon USING (true);
CREATE POLICY "mayorista_clients auth select"
  ON mayorista_clients FOR SELECT TO authenticated USING (true);
CREATE POLICY "mayorista_clients auth insert"
  ON mayorista_clients FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "mayorista_clients auth update"
  ON mayorista_clients FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "mayorista_clients auth delete"
  ON mayorista_clients FOR DELETE TO authenticated USING (true);

CREATE INDEX IF NOT EXISTS mayorista_clients_name_idx ON mayorista_clients (name);

-- Auto-update updated_at trigger
CREATE OR REPLACE FUNCTION update_mayorista_clients_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS mayorista_clients_updated_at ON mayorista_clients;
CREATE TRIGGER mayorista_clients_updated_at
  BEFORE UPDATE ON mayorista_clients
  FOR EACH ROW EXECUTE FUNCTION update_mayorista_clients_updated_at();

-- Wholesale products
CREATE TABLE IF NOT EXISTS mayorista_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL DEFAULT '',
  barcode text,
  quantity integer NOT NULL DEFAULT 0,
  min_quantity integer NOT NULL DEFAULT 0,
  unit text NOT NULL DEFAULT 'unidad',
  description text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE mayorista_products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "mayorista_products anon select"
  ON mayorista_products FOR SELECT TO anon USING (true);
CREATE POLICY "mayorista_products anon insert"
  ON mayorista_products FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "mayorista_products anon update"
  ON mayorista_products FOR UPDATE TO anon USING (true) WITH CHECK (true);
CREATE POLICY "mayorista_products anon delete"
  ON mayorista_products FOR DELETE TO anon USING (true);
CREATE POLICY "mayorista_products auth select"
  ON mayorista_products FOR SELECT TO authenticated USING (true);
CREATE POLICY "mayorista_products auth insert"
  ON mayorista_products FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "mayorista_products auth update"
  ON mayorista_products FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "mayorista_products auth delete"
  ON mayorista_products FOR DELETE TO authenticated USING (true);

CREATE INDEX IF NOT EXISTS mayorista_products_name_idx ON mayorista_products (name);
CREATE INDEX IF NOT EXISTS mayorista_products_barcode_idx ON mayorista_products (barcode);

-- Wholesale movements
CREATE TABLE IF NOT EXISTS mayorista_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES mayorista_products(id) ON DELETE RESTRICT,
  type text NOT NULL CHECK (type IN ('in', 'out', 'return')),
  quantity integer NOT NULL,
  notes text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE mayorista_movements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "mayorista_movements anon select"
  ON mayorista_movements FOR SELECT TO anon USING (true);
CREATE POLICY "mayorista_movements anon insert"
  ON mayorista_movements FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "mayorista_movements anon update"
  ON mayorista_movements FOR UPDATE TO anon USING (true) WITH CHECK (true);
CREATE POLICY "mayorista_movements auth select"
  ON mayorista_movements FOR SELECT TO authenticated USING (true);
CREATE POLICY "mayorista_movements auth insert"
  ON mayorista_movements FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "mayorista_movements auth update"
  ON mayorista_movements FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

CREATE INDEX IF NOT EXISTS mayorista_movements_product_id_idx ON mayorista_movements (product_id);
CREATE INDEX IF NOT EXISTS mayorista_movements_created_at_idx ON mayorista_movements (created_at DESC);

-- Wholesale sales
CREATE TABLE IF NOT EXISTS mayorista_sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  total integer NOT NULL DEFAULT 0,
  notes text NOT NULL DEFAULT '',
  seller text NOT NULL DEFAULT '',
  client_name text NOT NULL DEFAULT '',
  client_phone text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE mayorista_sales ENABLE ROW LEVEL SECURITY;

CREATE POLICY "mayorista_sales anon select"
  ON mayorista_sales FOR SELECT TO anon USING (true);
CREATE POLICY "mayorista_sales anon insert"
  ON mayorista_sales FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "mayorista_sales anon update"
  ON mayorista_sales FOR UPDATE TO anon USING (true) WITH CHECK (true);
CREATE POLICY "mayorista_sales auth select"
  ON mayorista_sales FOR SELECT TO authenticated USING (true);
CREATE POLICY "mayorista_sales auth insert"
  ON mayorista_sales FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "mayorista_sales auth update"
  ON mayorista_sales FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

CREATE INDEX IF NOT EXISTS mayorista_sales_created_at_idx ON mayorista_sales (created_at DESC);

-- Wholesale sale items
CREATE TABLE IF NOT EXISTS mayorista_sale_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id uuid NOT NULL REFERENCES mayorista_sales(id) ON DELETE CASCADE,
  product_id uuid REFERENCES mayorista_products(id) ON DELETE RESTRICT,
  product_name text NOT NULL DEFAULT '',
  quantity integer NOT NULL,
  unit text NOT NULL DEFAULT 'unidad',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE mayorista_sale_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "mayorista_sale_items anon select"
  ON mayorista_sale_items FOR SELECT TO anon USING (true);
CREATE POLICY "mayorista_sale_items anon insert"
  ON mayorista_sale_items FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "mayorista_sale_items auth select"
  ON mayorista_sale_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "mayorista_sale_items auth insert"
  ON mayorista_sale_items FOR INSERT TO authenticated WITH CHECK (true);

CREATE INDEX IF NOT EXISTS mayorista_sale_items_sale_id_idx ON mayorista_sale_items (sale_id);
CREATE INDEX IF NOT EXISTS mayorista_sale_items_product_id_idx ON mayorista_sale_items (product_id);
