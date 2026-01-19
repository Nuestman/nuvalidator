-- Generalize validation schema for multi-product support
-- This migration generalizes church-specific fields to organization-specific fields

-- Rename church_name to organization_name in customer_interviews
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'customer_interviews' AND column_name = 'church_name'
  ) THEN
    ALTER TABLE customer_interviews RENAME COLUMN church_name TO organization_name;
  END IF;
END $$;

-- Rename church_name to organization_name in online_form_submissions
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'online_form_submissions' AND column_name = 'church_name'
  ) THEN
    ALTER TABLE online_form_submissions RENAME COLUMN church_name TO organization_name;
  END IF;
END $$;

-- Rename church_size to organization_size in customer_interviews
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'customer_interviews' AND column_name = 'church_size'
  ) THEN
    ALTER TABLE customer_interviews RENAME COLUMN church_size TO organization_size;
  END IF;
END $$;

-- Rename church_size to organization_size in online_form_submissions
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'online_form_submissions' AND column_name = 'church_size'
  ) THEN
    ALTER TABLE online_form_submissions RENAME COLUMN church_size TO organization_size;
  END IF;
END $$;

-- Update interviewee_role to be more generic (remove church-specific roles)
-- Note: This keeps existing values but allows for more generic roles
-- The constraint will be updated in a separate migration if needed

