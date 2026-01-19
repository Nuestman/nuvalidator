-- Create system settings table for theme and configuration
CREATE TABLE IF NOT EXISTS system_settings (
  id INTEGER PRIMARY KEY DEFAULT 1,
  theme VARCHAR(50) DEFAULT 'default',
  church_name VARCHAR(255),
  church_logo_url TEXT,
  updated_at TIMESTAMP DEFAULT NOW(),
  CONSTRAINT single_row CHECK (id = 1)
);

-- Insert default settings
INSERT INTO system_settings (id, theme, church_name) 
VALUES (1, 'default', 'ChurchMGT')
ON CONFLICT (id) DO NOTHING;
