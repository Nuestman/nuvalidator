-- Add launch date tracking for ChurchMGT SaaS launch
-- This allows platform admins to set a launch date and send announcements

-- Create platform_launch_settings table if it doesn't exist
CREATE TABLE IF NOT EXISTS platform_launch_settings (
  id INTEGER PRIMARY KEY DEFAULT 1,
  launch_date TIMESTAMP,
  launch_announcement_sent BOOLEAN DEFAULT false,
  announcement_sent_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT platform_launch_settings_single_row CHECK (id = 1)
);

-- Insert default row if none exists (using DO block to handle potential constraint issues)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM platform_launch_settings WHERE id = 1) THEN
    INSERT INTO platform_launch_settings (id, launch_date, launch_announcement_sent)
    VALUES (1, NULL, false);
  END IF;
END $$;

-- Create index for quick lookup
CREATE INDEX IF NOT EXISTS idx_platform_launch_settings_id ON platform_launch_settings(id);

