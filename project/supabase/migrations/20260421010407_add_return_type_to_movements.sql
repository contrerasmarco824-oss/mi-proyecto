/*
  # Add 'return' type to movements

  1. Changes
    - Drops the existing check constraint on movements.type that only allows 'in' or 'out'
    - Adds a new check constraint that also allows 'return'
  2. Notes
    - 'return' movements represent product returns — stock goes back up
    - Existing 'in' and 'out' rows are unaffected
*/

ALTER TABLE movements DROP CONSTRAINT IF EXISTS movements_type_check;

ALTER TABLE movements ADD CONSTRAINT movements_type_check
  CHECK (type = ANY (ARRAY['in'::text, 'out'::text, 'return'::text]));
