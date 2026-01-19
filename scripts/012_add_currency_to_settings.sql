-- Add currency column to system_settings table
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='system_settings' AND column_name='currency'
  ) THEN
    ALTER TABLE system_settings ADD COLUMN currency VARCHAR(10) DEFAULT 'USD';
  END IF;
END $$;

-- Update existing settings to have default currency if null
UPDATE system_settings SET currency = 'USD' WHERE currency IS NULL;

