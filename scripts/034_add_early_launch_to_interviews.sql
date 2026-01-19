-- Add early launch interest fields to customer_interviews table
-- This allows tracking early launch interest from one-on-one interviews as well

ALTER TABLE customer_interviews
ADD COLUMN IF NOT EXISTS early_launch_interest BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS early_launch_email VARCHAR(255);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_customer_interviews_early_launch 
ON customer_interviews(early_launch_interest) 
WHERE early_launch_interest = true;

-- Update the early_launch_list view to include interviews
DROP VIEW IF EXISTS early_launch_list;

CREATE VIEW early_launch_list AS
SELECT 
  id,
  COALESCE(interviewee_name, 'Unnamed') as submitter_name,
  COALESCE(early_launch_email, interviewee_email) as contact_email,
  interviewee_role as submitter_role,
  church_name,
  church_size,
  location,
  'interview' as form_type,
  created_at,
  'completed' as status
FROM customer_interviews
WHERE early_launch_interest = true

UNION ALL

SELECT 
  id,
  COALESCE(submitter_name, 'Anonymous') as submitter_name,
  COALESCE(early_launch_email, submitter_email) as contact_email,
  submitter_role,
  church_name,
  church_size,
  location,
  form_type::text as form_type,
  created_at,
  status
FROM online_form_submissions
WHERE early_launch_interest = true;

