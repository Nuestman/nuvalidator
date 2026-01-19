-- Add product_id to validation tables
-- This migration adds product context to all validation data

-- Add product_id to customer_interviews
ALTER TABLE customer_interviews 
  ADD COLUMN IF NOT EXISTS product_id INTEGER REFERENCES products(id) ON DELETE CASCADE;

-- Add product_id to online_form_submissions
ALTER TABLE online_form_submissions 
  ADD COLUMN IF NOT EXISTS product_id INTEGER REFERENCES products(id) ON DELETE CASCADE;

-- Add product_id to validation_insights
ALTER TABLE validation_insights 
  ADD COLUMN IF NOT EXISTS product_id INTEGER REFERENCES products(id) ON DELETE CASCADE;

-- Add product_id to platform_launch_settings (if it exists)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'platform_launch_settings') THEN
    ALTER TABLE platform_launch_settings 
      ADD COLUMN IF NOT EXISTS product_id INTEGER REFERENCES products(id) ON DELETE CASCADE;
  END IF;
END $$;

-- Create indexes for product_id
CREATE INDEX IF NOT EXISTS idx_customer_interviews_product ON customer_interviews(product_id);
CREATE INDEX IF NOT EXISTS idx_online_form_submissions_product ON online_form_submissions(product_id);
CREATE INDEX IF NOT EXISTS idx_validation_insights_product ON validation_insights(product_id);

-- Make product_id NOT NULL after data migration (optional - comment out if you have existing data)
-- ALTER TABLE customer_interviews ALTER COLUMN product_id SET NOT NULL;
-- ALTER TABLE online_form_submissions ALTER COLUMN product_id SET NOT NULL;
-- ALTER TABLE validation_insights ALTER COLUMN product_id SET NOT NULL;

