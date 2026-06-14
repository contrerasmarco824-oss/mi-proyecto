/*
  # Create sales tables for Caja (Point of Sale)

  1. New Tables
    - `sales`
      - `id` (uuid, primary key)
      - `total` (numeric) - total amount of the sale
      - `notes` (text) - optional notes
      - `created_at` (timestamptz)

    - `sale_items`
      - `id` (uuid, primary key)
      - `sale_id` (uuid, FK -> sales) - which sale this item belongs to
      - `product_id` (uuid, FK -> products) - which product was sold
      - `product_name` (text) - snapshot of product name at time of sale
      - `quantity` (numeric) - units sold
      - `unit` (text) - unit of measure snapshot
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on both tables
    - Allow full access for anon and authenticated roles (same pattern as existing tables)

  3. Notes
    - product_name is stored as a snapshot so history is preserved even if product is renamed
    - Each confirmed sale triggers stock deduction via the existing movements table
*/

CREATE TABLE IF NOT EXISTS sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  total numeric NOT NULL DEFAULT 0,
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE sales ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all access to sales for anon"
  ON sales FOR SELECT TO anon USING (true);

CREATE POLICY "Allow insert sales for anon"
  ON sales FOR INSERT TO anon WITH CHECK (true);

CREATE POLICY "Allow update sales for anon"
  ON sales FOR UPDATE TO anon USING (true) WITH CHECK (true);

CREATE POLICY "Allow delete sales for anon"
  ON sales FOR DELETE TO anon USING (true);

CREATE POLICY "Allow all access to sales for authenticated"
  ON sales FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow insert sales for authenticated"
  ON sales FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Allow update sales for authenticated"
  ON sales FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Allow delete sales for authenticated"
  ON sales FOR DELETE TO authenticated USING (true);

-- Sale items table
CREATE TABLE IF NOT EXISTS sale_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id uuid NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  product_name text NOT NULL DEFAULT '',
  quantity numeric NOT NULL CHECK (quantity > 0),
  unit text NOT NULL DEFAULT 'unidad',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE sale_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow select sale_items for anon"
  ON sale_items FOR SELECT TO anon USING (true);

CREATE POLICY "Allow insert sale_items for anon"
  ON sale_items FOR INSERT TO anon WITH CHECK (true);

CREATE POLICY "Allow update sale_items for anon"
  ON sale_items FOR UPDATE TO anon USING (true) WITH CHECK (true);

CREATE POLICY "Allow delete sale_items for anon"
  ON sale_items FOR DELETE TO anon USING (true);

CREATE POLICY "Allow select sale_items for authenticated"
  ON sale_items FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow insert sale_items for authenticated"
  ON sale_items FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Allow update sale_items for authenticated"
  ON sale_items FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Allow delete sale_items for authenticated"
  ON sale_items FOR DELETE TO authenticated USING (true);

-- Index for performance
CREATE INDEX IF NOT EXISTS sale_items_sale_id_idx ON sale_items(sale_id);
CREATE INDEX IF NOT EXISTS sale_items_product_id_idx ON sale_items(product_id);
CREATE INDEX IF NOT EXISTS sales_created_at_idx ON sales(created_at DESC);
