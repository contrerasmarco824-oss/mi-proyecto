/*
  # Add seller column to sales and movements

  1. Changes
    - Adds `seller` text column to `sales` table (who processed the sale)
    - Defaults to empty string so existing rows are unaffected
  2. Notes
    - Used to track which user (Marco, Maria, etc.) registered each sale
    - Movement notes already carry freeform text; seller is stored on the sale record
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'sales' AND column_name = 'seller'
  ) THEN
    ALTER TABLE sales ADD COLUMN seller text NOT NULL DEFAULT '';
  END IF;
END $$;
