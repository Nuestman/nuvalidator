-- Add early launch interest fields to online_form_submissions table
ALTER TABLE online_form_submissions
ADD COLUMN IF NOT EXISTS early_launch_interest BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS early_launch_email VARCHAR(255);

-- Create index for easy querying of early launch list
CREATE INDEX IF NOT EXISTS idx_online_form_submissions_early_launch ON online_form_submissions(early_launch_interest) WHERE early_launch_interest = TRUE;

-- Create early_launch_list view for easy access
CREATE OR REPLACE VIEW early_launch_list AS
SELECT 
  id,
  submitter_name,
  COALESCE(early_launch_email, submitter_email) as contact_email,
  submitter_role,
  church_name,
  church_size,
  location,
  form_type,
  created_at,
  status
FROM online_form_submissions
WHERE early_launch_interest = TRUE
ORDER BY created_at DESC;

