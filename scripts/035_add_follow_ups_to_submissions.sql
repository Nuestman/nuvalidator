-- Add follow-up actions table for form submissions
-- This allows tracking follow-up actions for online form submissions similar to interviews

CREATE TABLE IF NOT EXISTS submission_follow_ups (
  id SERIAL PRIMARY KEY,
  submission_id INTEGER NOT NULL REFERENCES online_form_submissions(id) ON DELETE CASCADE,
  action_type VARCHAR(100) NOT NULL, -- 'send_thank_you', 'request_introduction', 'schedule_follow_up', etc.
  action_description TEXT,
  due_date DATE,
  completed BOOLEAN DEFAULT FALSE,
  completed_at TIMESTAMP WITH TIME ZONE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_submission_follow_ups_submission_id 
ON submission_follow_ups(submission_id);

CREATE INDEX IF NOT EXISTS idx_submission_follow_ups_completed 
ON submission_follow_ups(completed);

-- Create trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_submission_follow_ups_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_submission_follow_ups_updated_at
  BEFORE UPDATE ON submission_follow_ups
  FOR EACH ROW
  EXECUTE FUNCTION update_submission_follow_ups_updated_at();

