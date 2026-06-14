/*
  # Sistema de Inventario - Tablas principales

  ## Tablas creadas

  ### products
  - `id` (uuid, clave primaria)
  - `name` (texto, nombre del producto)
  - `barcode` (texto, código de barras - único)
  - `quantity` (entero, cantidad actual en inventario)
  - `min_quantity` (entero, cantidad mínima de alerta)
  - `unit` (texto, unidad de medida: unidad, kg, litro, etc.)
  - `description` (texto, descripción opcional)
  - `created_at` / `updated_at` (timestamps)

  ### movements
  - `id` (uuid, clave primaria)
  - `product_id` (uuid, referencia a products)
  - `type` (texto: 'in' = entrada, 'out' = salida)
  - `quantity` (entero, cantidad movida)
  - `notes` (texto, notas opcionales)
  - `created_at` (timestamp)

  ## Seguridad
  - RLS habilitado en ambas tablas
  - Acceso público para lectura y escritura (sistema interno sin auth)
*/

CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  barcode text UNIQUE,
  quantity integer NOT NULL DEFAULT 0,
  min_quantity integer NOT NULL DEFAULT 0,
  unit text NOT NULL DEFAULT 'unidad',
  description text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('in', 'out')),
  quantity integer NOT NULL CHECK (quantity > 0),
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_products_barcode ON products(barcode);
CREATE INDEX IF NOT EXISTS idx_products_name ON products(name);
CREATE INDEX IF NOT EXISTS idx_movements_product_id ON movements(product_id);
CREATE INDEX IF NOT EXISTS idx_movements_created_at ON movements(created_at DESC);

ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE movements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all on products"
  ON products FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Allow insert on products"
  ON products FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Allow update on products"
  ON products FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow delete on products"
  ON products FOR DELETE
  TO anon, authenticated
  USING (true);

CREATE POLICY "Allow all on movements"
  ON movements FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Allow insert on movements"
  ON movements FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE OR REPLACE FUNCTION update_product_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_products_updated_at
  BEFORE UPDATE ON products
  FOR EACH ROW
  EXECUTE FUNCTION update_product_updated_at();
