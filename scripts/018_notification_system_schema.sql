-- ============================================================================
-- Notification System Schema
-- ============================================================================
-- This migration creates the tables and structures needed for a comprehensive
-- tenant-scoped notification system supporting email, push, and in-app notifications.

-- ============================================================================
-- Step 1: Create Notification Templates Table
-- ============================================================================
-- Stores customizable notification templates for each tenant
CREATE TABLE IF NOT EXISTS notification_templates (
  id SERIAL PRIMARY KEY,
  tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  template_type VARCHAR(100) NOT NULL, -- e.g., 'welcome_email', 'password_reset', 'event_reminder'
  notification_channel VARCHAR(50) NOT NULL, -- 'email', 'push', 'in_app'
  subject VARCHAR(255), -- For email notifications
  title VARCHAR(255), -- For push/in-app notifications
  body_template TEXT NOT NULL, -- Template with placeholders like {{user_name}}, {{church_name}}
  html_template TEXT, -- Optional HTML template for email
  variables JSONB DEFAULT '{}', -- Available variables for this template
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(tenant_id, template_type, notification_channel)
);

CREATE INDEX IF NOT EXISTS idx_notification_templates_tenant ON notification_templates(tenant_id);
CREATE INDEX IF NOT EXISTS idx_notification_templates_type ON notification_templates(template_type);

-- ============================================================================
-- Step 2: Create Tenant Notification Settings Table
-- ============================================================================
-- Stores tenant-level notification preferences and channel configurations
CREATE TABLE IF NOT EXISTS tenant_notification_settings (
  id SERIAL PRIMARY KEY,
  tenant_id INTEGER NOT NULL UNIQUE REFERENCES tenants(id) ON DELETE CASCADE,
  
  -- Email settings
  email_enabled BOOLEAN DEFAULT true,
  email_from_name VARCHAR(255),
  email_from_address VARCHAR(255),
  email_reply_to VARCHAR(255),
  
  -- Push notification settings
  push_enabled BOOLEAN DEFAULT false,
  push_api_key TEXT,
  push_api_secret TEXT,
  push_project_id VARCHAR(255),
  
  -- Notification preferences (JSONB for flexibility)
  notification_preferences JSONB DEFAULT '{}',
  -- Example structure:
  -- {
  --   "eventCreation": { "email": true, "push": false, "inApp": true },
  --   "prayerRequest": { "email": true, "push": true, "inApp": false },
  --   "passwordReset": { "email": true, "push": false, "inApp": false }
  -- }
  
  -- Notification frequency settings
  notification_frequency JSONB DEFAULT '{}',
  -- Example structure:
  -- {
  --   "eventReminders": "daily",
  --   "donationReceipts": "instant",
  --   "prayerRequestUpdates": "daily"
  -- }
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_tenant_notification_settings_tenant ON tenant_notification_settings(tenant_id);

-- ============================================================================
-- Step 3: Create Notifications Table
-- ============================================================================
-- Stores all notifications sent to users
CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  notification_type VARCHAR(100) NOT NULL, -- e.g., 'welcome', 'password_reset', 'event_reminder'
  notification_channel VARCHAR(50) NOT NULL, -- 'email', 'push', 'in_app'
  
  -- Notification content
  subject VARCHAR(255),
  title VARCHAR(255),
  body TEXT NOT NULL,
  html_body TEXT, -- For email notifications
  
  -- Status tracking
  status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'sent', 'delivered', 'failed', 'read'
  sent_at TIMESTAMP,
  delivered_at TIMESTAMP,
  read_at TIMESTAMP,
  error_message TEXT,
  
  -- Metadata
  metadata JSONB DEFAULT '{}', -- Additional data like links, actions, etc.
  priority VARCHAR(20) DEFAULT 'normal', -- 'low', 'normal', 'high', 'urgent'
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_notifications_tenant ON notifications(tenant_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_status ON notifications(status);
CREATE INDEX IF NOT EXISTS idx_notifications_type ON notifications(notification_type);
CREATE INDEX IF NOT EXISTS idx_notifications_created ON notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user_status ON notifications(user_id, status);

-- ============================================================================
-- Step 4: Create User Notification Preferences Table
-- ============================================================================
-- Allows individual users to customize their notification preferences
CREATE TABLE IF NOT EXISTS user_notification_preferences (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  
  -- Channel preferences
  email_enabled BOOLEAN DEFAULT true,
  push_enabled BOOLEAN DEFAULT true,
  in_app_enabled BOOLEAN DEFAULT true,
  
  -- Type-specific preferences (JSONB for flexibility)
  type_preferences JSONB DEFAULT '{}',
  -- Example structure:
  -- {
  --   "eventReminders": { "email": true, "push": false, "inApp": true },
  --   "prayerRequests": { "email": false, "push": true, "inApp": true }
  -- }
  
  -- Frequency preferences
  frequency_preferences JSONB DEFAULT '{}',
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, tenant_id)
);

CREATE INDEX IF NOT EXISTS idx_user_notification_preferences_user ON user_notification_preferences(user_id);
CREATE INDEX IF NOT EXISTS idx_user_notification_preferences_tenant ON user_notification_preferences(tenant_id);

-- ============================================================================
-- Step 5: Create Notification Logs Table (Optional - for detailed tracking)
-- ============================================================================
-- Detailed logs for debugging and analytics
CREATE TABLE IF NOT EXISTS notification_logs (
  id SERIAL PRIMARY KEY,
  notification_id INTEGER REFERENCES notifications(id) ON DELETE CASCADE,
  tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  event_type VARCHAR(100) NOT NULL, -- 'sent', 'delivered', 'opened', 'clicked', 'bounced', 'failed'
  event_data JSONB DEFAULT '{}',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_notification_logs_notification ON notification_logs(notification_id);
CREATE INDEX IF NOT EXISTS idx_notification_logs_tenant ON notification_logs(tenant_id);
CREATE INDEX IF NOT EXISTS idx_notification_logs_created ON notification_logs(created_at DESC);

-- ============================================================================
-- Step 6: Create Triggers for updated_at
-- ============================================================================
DROP TRIGGER IF EXISTS update_notification_templates_updated_at ON notification_templates;
CREATE TRIGGER update_notification_templates_updated_at
    BEFORE UPDATE ON notification_templates
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_tenant_notification_settings_updated_at ON tenant_notification_settings;
CREATE TRIGGER update_tenant_notification_settings_updated_at
    BEFORE UPDATE ON tenant_notification_settings
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_notifications_updated_at ON notifications;
CREATE TRIGGER update_notifications_updated_at
    BEFORE UPDATE ON notifications
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_user_notification_preferences_updated_at ON user_notification_preferences;
CREATE TRIGGER update_user_notification_preferences_updated_at
    BEFORE UPDATE ON user_notification_preferences
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- Step 7: Insert Default Templates for Existing Tenants
-- ============================================================================
-- This will create default templates for each tenant that already exists
DO $$
DECLARE
  tenant_record RECORD;
BEGIN
  FOR tenant_record IN SELECT id, name FROM tenants
  LOOP
    -- Welcome email template
    INSERT INTO notification_templates (tenant_id, template_type, notification_channel, subject, title, body_template, html_template, variables)
    VALUES (
      tenant_record.id,
      'welcome_email',
      'email',
      'Welcome to {{church_name}}',
      NULL,
      'Dear {{user_name}},\n\nWelcome to {{church_name}}! We are excited to have you join our community.\n\nYour account has been created successfully. Please log in using the following credentials:\n\nEmail: {{user_email}}\nPassword: {{temporary_password}}\n\nPlease change your password after your first login.\n\nBest regards,\n{{church_name}} Team',
      '<html><body><h1>Welcome to {{church_name}}</h1><p>Dear {{user_name}},</p><p>Welcome to {{church_name}}! We are excited to have you join our community.</p><p>Your account has been created successfully. Please log in using the following credentials:</p><ul><li>Email: {{user_email}}</li><li>Password: {{temporary_password}}</li></ul><p>Please change your password after your first login.</p><p>Best regards,<br>{{church_name}} Team</p></body></html>',
      '{"user_name", "user_email", "church_name", "temporary_password"}'::jsonb
    )
    ON CONFLICT (tenant_id, template_type, notification_channel) DO NOTHING;

    -- Password reset template
    INSERT INTO notification_templates (tenant_id, template_type, notification_channel, subject, title, body_template, html_template, variables)
    VALUES (
      tenant_record.id,
      'password_reset',
      'email',
      'Reset Your Password - {{church_name}}',
      NULL,
      'Dear {{user_name}},\n\nYou requested to reset your password for your {{church_name}} account.\n\nClick the link below to reset your password:\n\n{{reset_link}}\n\nThis link will expire in {{expiry_hours}} hours.\n\nIf you did not request this, please ignore this email.\n\nBest regards,\n{{church_name}} Team',
      '<html><body><h1>Reset Your Password</h1><p>Dear {{user_name}},</p><p>You requested to reset your password for your {{church_name}} account.</p><p><a href="{{reset_link}}">Click here to reset your password</a></p><p>This link will expire in {{expiry_hours}} hours.</p><p>If you did not request this, please ignore this email.</p><p>Best regards,<br>{{church_name}} Team</p></body></html>',
      '{"user_name", "church_name", "reset_link", "expiry_hours"}'::jsonb
    )
    ON CONFLICT (tenant_id, template_type, notification_channel) DO NOTHING;

    -- Event reminder template
    INSERT INTO notification_templates (tenant_id, template_type, notification_channel, subject, title, body_template, html_template, variables)
    VALUES (
      tenant_record.id,
      'event_reminder',
      'email',
      'Upcoming Event: {{event_title}}',
      NULL,
      'Dear {{user_name}},\n\nThis is a reminder about an upcoming event:\n\nEvent: {{event_title}}\nDate: {{event_date}}\nTime: {{event_time}}\nLocation: {{event_location}}\n\n{{event_description}}\n\nWe hope to see you there!\n\nBest regards,\n{{church_name}} Team',
      '<html><body><h1>Upcoming Event: {{event_title}}</h1><p>Dear {{user_name}},</p><p>This is a reminder about an upcoming event:</p><ul><li>Event: {{event_title}}</li><li>Date: {{event_date}}</li><li>Time: {{event_time}}</li><li>Location: {{event_location}}</li></ul><p>{{event_description}}</p><p>We hope to see you there!</p><p>Best regards,<br>{{church_name}} Team</p></body></html>',
      '{"user_name", "church_name", "event_title", "event_date", "event_time", "event_location", "event_description"}'::jsonb
    )
    ON CONFLICT (tenant_id, template_type, notification_channel) DO NOTHING;

    -- Prayer request notification template
    INSERT INTO notification_templates (tenant_id, template_type, notification_channel, subject, title, body_template, html_template, variables)
    VALUES (
      tenant_record.id,
      'prayer_request',
      'email',
      'New Prayer Request: {{request_title}}',
      NULL,
      'Dear {{user_name}},\n\nA new prayer request has been submitted:\n\n{{request_title}}\n\n{{request_content}}\n\nSubmitted by: {{submitter_name}}\n\nPlease keep this in your prayers.\n\nBest regards,\n{{church_name}} Team',
      '<html><body><h1>New Prayer Request: {{request_title}}</h1><p>Dear {{user_name}},</p><p>A new prayer request has been submitted:</p><h2>{{request_title}}</h2><p>{{request_content}}</p><p>Submitted by: {{submitter_name}}</p><p>Please keep this in your prayers.</p><p>Best regards,<br>{{church_name}} Team</p></body></html>',
      '{"user_name", "church_name", "request_title", "request_content", "submitter_name"}'::jsonb
    )
    ON CONFLICT (tenant_id, template_type, notification_channel) DO NOTHING;

    -- Default tenant notification settings
    INSERT INTO tenant_notification_settings (tenant_id, email_enabled, email_from_name, email_from_address)
    VALUES (
      tenant_record.id,
      true,
      tenant_record.name,
      'noreply@churchmgt.com'
    )
    ON CONFLICT (tenant_id) DO NOTHING;
  END LOOP;
END $$;

-- ============================================================================
-- Migration Notes
-- ============================================================================
-- After running this migration:
-- 1. Default notification templates will be created for all existing tenants
-- 2. Default notification settings will be created for all existing tenants
-- 3. Use the notification service to send notifications (see lib/notifications.ts)
-- 4. Customize templates and settings via the admin UI or API
-- ============================================================================



