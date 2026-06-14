/*
  # Seed mayorista_products from main products catalog

  1. Purpose
    - Copy all existing products from `products` into `mayorista_products` with quantity = 0
    - Preserves name, barcode, min_quantity, unit, description
    - Stock (quantity) stays at 0 because mayorista maintains its own independent stock
  2. Safety
    - Skips any product that already exists in mayorista_products with the same name
    - No destructive operations: only inserts new rows
    - Does NOT modify any existing mayorista_products row
*/

INSERT INTO mayorista_products (name, barcode, quantity, min_quantity, unit, description)
SELECT
  p.name,
  p.barcode,
  0 AS quantity,
  p.min_quantity,
  p.unit,
  p.description
FROM products p
WHERE NOT EXISTS (
  SELECT 1 FROM mayorista_products m
  WHERE lower(m.name) = lower(p.name)
);
