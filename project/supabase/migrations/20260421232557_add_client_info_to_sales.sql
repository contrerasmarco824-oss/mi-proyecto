/*
  # Add client information columns to sales table

  1. Changes
    - Add `client_name`, `client_cedula`, `client_phone` columns to `sales` table
    - These snapshot the client info at time of sale so receipts can be reprinted later
  2. Notes
    - Columns are nullable/default empty so existing rows remain valid
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'sales' AND column_name = 'client_name'
  ) THEN
    ALTER TABLE sales ADD COLUMN client_name text DEFAULT '';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'sales' AND column_name = 'client_cedula'
  ) THEN
    ALTER TABLE sales ADD COLUMN client_cedula text DEFAULT '';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'sales' AND column_name = 'client_phone'
  ) THEN
    ALTER TABLE sales ADD COLUMN client_phone text DEFAULT '';
  END IF;
END $$;
