-- ============================================================================
-- Database Export
-- ============================================================================
-- Export Type: Schema Only
-- Environment: Development
-- Database: neondb
-- Export Date: 2025-12-25T20:09:02.283Z
-- Database Version: PostgreSQL 17.7 (bdc8956) on aarch64-unknown-linux-gnu, compiled by gcc (Debian 12.2.0-14+deb12u1) 12.2.0, 64-bit
-- ============================================================================

CREATE TABLE IF NOT EXISTS announcement_categories (
  id INTEGER NOT NULL DEFAULT nextval('announcement_categories_id_seq'::regclass),
  name VARCHAR(100) NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  tenant_id INTEGER
);

CREATE TABLE IF NOT EXISTS announcements (
  id INTEGER NOT NULL DEFAULT nextval('announcements_id_seq'::regclass),
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  category VARCHAR(100),
  priority VARCHAR(50) DEFAULT 'normal'::character varying,
  published_by INTEGER,
  published_at TIMESTAMP WITHOUT TIME ZONE,
  expires_at TIMESTAMP WITHOUT TIME ZONE,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  category_id INTEGER,
  tenant_id INTEGER
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER NOT NULL DEFAULT nextval('audit_logs_id_seq'::regclass),
  user_id INTEGER,
  action VARCHAR(255) NOT NULL,
  table_name VARCHAR(255) NOT NULL,
  record_id INTEGER,
  old_values JSONB,
  new_values JSONB,
  ip_address VARCHAR(50),
  user_agent TEXT,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  tenant_id INTEGER
);

CREATE TABLE IF NOT EXISTS budgets (
  id INTEGER NOT NULL DEFAULT nextval('budgets_id_seq'::regclass),
  fiscal_year INTEGER NOT NULL,
  category_type VARCHAR(50) NOT NULL,
  category_id INTEGER NOT NULL,
  allocated_amount NUMERIC(15,2) NOT NULL,
  notes TEXT,
  created_by INTEGER,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  tenant_id INTEGER
);

CREATE TABLE IF NOT EXISTS event_attendance (
  id INTEGER NOT NULL DEFAULT nextval('event_attendance_id_seq'::regclass),
  event_id INTEGER,
  member_id INTEGER,
  attendance_status VARCHAR(50) DEFAULT 'registered'::character varying,
  checked_in_at TIMESTAMP WITHOUT TIME ZONE,
  checked_in_by INTEGER,
  notes TEXT,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS event_types (
  id INTEGER NOT NULL DEFAULT nextval('event_types_id_seq'::regclass),
  name VARCHAR(100) NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  tenant_id INTEGER
);

CREATE TABLE IF NOT EXISTS events (
  id INTEGER NOT NULL DEFAULT nextval('events_id_seq'::regclass),
  title VARCHAR(255) NOT NULL,
  description TEXT,
  event_type VARCHAR(100),
  start_date TIMESTAMP WITHOUT TIME ZONE NOT NULL,
  end_date TIMESTAMP WITHOUT TIME ZONE NOT NULL,
  location VARCHAR(255),
  organizer_id INTEGER,
  ministry_id INTEGER,
  max_attendees INTEGER,
  registration_required BOOLEAN DEFAULT false,
  status VARCHAR(50) DEFAULT 'scheduled'::character varying,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  event_type_id INTEGER,
  tenant_id INTEGER
);

CREATE TABLE IF NOT EXISTS expense_categories (
  id INTEGER NOT NULL DEFAULT nextval('expense_categories_id_seq'::regclass),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  budget_limit NUMERIC(15,2),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  display_order INTEGER DEFAULT 0,
  tenant_id INTEGER
);

CREATE TABLE IF NOT EXISTS expense_transactions (
  id INTEGER NOT NULL DEFAULT nextval('expense_transactions_id_seq'::regclass),
  category_id INTEGER,
  amount NUMERIC(15,2) NOT NULL,
  transaction_date DATE NOT NULL,
  payment_method VARCHAR(50),
  payee VARCHAR(255) NOT NULL,
  reference_number VARCHAR(255),
  description TEXT NOT NULL,
  invoice_number VARCHAR(255),
  recorded_by INTEGER,
  approved_by INTEGER,
  approval_status VARCHAR(50) DEFAULT 'pending'::character varying,
  approval_date TIMESTAMP WITHOUT TIME ZONE,
  notes TEXT,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  tenant_id INTEGER
);

CREATE TABLE IF NOT EXISTS income_categories (
  id INTEGER NOT NULL DEFAULT nextval('income_categories_id_seq'::regclass),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  display_order INTEGER DEFAULT 0,
  tenant_id INTEGER
);

CREATE TABLE IF NOT EXISTS income_transactions (
  id INTEGER NOT NULL DEFAULT nextval('income_transactions_id_seq'::regclass),
  category_id INTEGER,
  member_id INTEGER,
  amount NUMERIC(15,2) NOT NULL,
  transaction_date DATE NOT NULL,
  payment_method VARCHAR(50),
  reference_number VARCHAR(255),
  description TEXT,
  receipt_number VARCHAR(255),
  recorded_by INTEGER,
  approved_by INTEGER,
  approval_status VARCHAR(50) DEFAULT 'pending'::character varying,
  approval_date TIMESTAMP WITHOUT TIME ZONE,
  notes TEXT,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  tenant_id INTEGER
);

CREATE TABLE IF NOT EXISTS members (
  id INTEGER NOT NULL DEFAULT nextval('members_id_seq'::regclass),
  user_id INTEGER,
  phone VARCHAR(50),
  address TEXT,
  date_of_birth DATE,
  membership_status VARCHAR(50) DEFAULT 'active'::character varying,
  joined_date DATE DEFAULT CURRENT_DATE,
  notes TEXT,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  avatar_url TEXT,
  tenant_id INTEGER
);

CREATE TABLE IF NOT EXISTS ministries (
  id INTEGER NOT NULL DEFAULT nextval('ministries_id_seq'::regclass),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  leader_id INTEGER,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  tenant_id INTEGER
);

CREATE TABLE IF NOT EXISTS ministry_members (
  id INTEGER NOT NULL DEFAULT nextval('ministry_members_id_seq'::regclass),
  ministry_id INTEGER,
  member_id INTEGER,
  role VARCHAR(100),
  joined_date DATE DEFAULT CURRENT_DATE,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS notification_logs (
  id INTEGER NOT NULL DEFAULT nextval('notification_logs_id_seq'::regclass),
  notification_id INTEGER,
  tenant_id INTEGER NOT NULL,
  event_type VARCHAR(100) NOT NULL,
  event_data JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS notification_templates (
  id INTEGER NOT NULL DEFAULT nextval('notification_templates_id_seq'::regclass),
  tenant_id INTEGER NOT NULL,
  template_type VARCHAR(100) NOT NULL,
  notification_channel VARCHAR(50) NOT NULL,
  subject VARCHAR(255),
  title VARCHAR(255),
  body_template TEXT NOT NULL,
  html_template TEXT,
  variables JSONB DEFAULT '{}'::jsonb,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER NOT NULL DEFAULT nextval('notifications_id_seq'::regclass),
  tenant_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  notification_type VARCHAR(100) NOT NULL,
  notification_channel VARCHAR(50) NOT NULL,
  subject VARCHAR(255),
  title VARCHAR(255),
  body TEXT NOT NULL,
  html_body TEXT,
  status VARCHAR(50) DEFAULT 'pending'::character varying,
  sent_at TIMESTAMP WITHOUT TIME ZONE,
  delivered_at TIMESTAMP WITHOUT TIME ZONE,
  read_at TIMESTAMP WITHOUT TIME ZONE,
  error_message TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  priority VARCHAR(20) DEFAULT 'normal'::character varying,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS platform_audit_logs (
  id INTEGER NOT NULL DEFAULT nextval('platform_audit_logs_id_seq'::regclass),
  system_user_id INTEGER NOT NULL,
  action VARCHAR(255) NOT NULL,
  target_type VARCHAR(100) NOT NULL,
  target_id INTEGER,
  old_values JSONB,
  new_values JSONB,
  ip_address VARCHAR(50),
  user_agent TEXT,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS prayer_categories (
  id INTEGER NOT NULL DEFAULT nextval('prayer_categories_id_seq'::regclass),
  name VARCHAR(100) NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  tenant_id INTEGER
);

CREATE TABLE IF NOT EXISTS prayer_requests (
  id INTEGER NOT NULL DEFAULT nextval('prayer_requests_id_seq'::regclass),
  member_id INTEGER,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(100),
  priority VARCHAR(50) DEFAULT 'normal'::character varying,
  status VARCHAR(50) DEFAULT 'active'::character varying,
  is_public BOOLEAN DEFAULT true,
  answered_date DATE,
  answered_testimony TEXT,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  category_id INTEGER,
  tenant_id INTEGER
);

CREATE TABLE IF NOT EXISTS prayer_responses (
  id INTEGER NOT NULL DEFAULT nextval('prayer_responses_id_seq'::regclass),
  prayer_request_id INTEGER,
  member_id INTEGER,
  prayed_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  comment TEXT,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS roles (
  id INTEGER NOT NULL DEFAULT nextval('roles_id_seq'::regclass),
  name VARCHAR(50) NOT NULL,
  description TEXT,
  is_system_role BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sessions (
  id INTEGER NOT NULL DEFAULT nextval('sessions_id_seq'::regclass),
  user_id INTEGER,
  session_token VARCHAR(255) NOT NULL,
  expires_at TIMESTAMP WITHOUT TIME ZONE NOT NULL,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  tenant_id INTEGER
);

CREATE TABLE IF NOT EXISTS system_settings (
  id INTEGER NOT NULL,
  theme VARCHAR(50) DEFAULT 'default'::character varying,
  church_name VARCHAR(255),
  church_logo_url TEXT,
  updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT now(),
  currency VARCHAR(10) DEFAULT 'USD'::character varying,
  tenant_id INTEGER
);

CREATE TABLE IF NOT EXISTS tenant_notification_settings (
  id INTEGER NOT NULL DEFAULT nextval('tenant_notification_settings_id_seq'::regclass),
  tenant_id INTEGER NOT NULL,
  email_enabled BOOLEAN DEFAULT true,
  email_from_name VARCHAR(255),
  email_from_address VARCHAR(255),
  email_reply_to VARCHAR(255),
  push_enabled BOOLEAN DEFAULT false,
  push_api_key TEXT,
  push_api_secret TEXT,
  push_project_id VARCHAR(255),
  notification_preferences JSONB DEFAULT '{}'::jsonb,
  notification_frequency JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tenants (
  id INTEGER NOT NULL DEFAULT nextval('tenants_id_seq'::regclass),
  name VARCHAR(255) NOT NULL,
  subdomain VARCHAR(100),
  is_active BOOLEAN DEFAULT true,
  settings JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  approval_status VARCHAR(50) DEFAULT 'pending'::character varying,
  approved_by INTEGER,
  approved_at TIMESTAMP WITHOUT TIME ZONE,
  rejection_reason TEXT,
  organization_type VARCHAR(100),
  plan_type VARCHAR(50),
  subscription_status VARCHAR(50),
  trial_ends_at TIMESTAMP WITHOUT TIME ZONE,
  deleted_at TIMESTAMP WITHOUT TIME ZONE,
  require_2fa BOOLEAN DEFAULT false
);

CREATE TABLE IF NOT EXISTS user_notification_preferences (
  id INTEGER NOT NULL DEFAULT nextval('user_notification_preferences_id_seq'::regclass),
  user_id INTEGER NOT NULL,
  tenant_id INTEGER NOT NULL,
  email_enabled BOOLEAN DEFAULT true,
  push_enabled BOOLEAN DEFAULT true,
  in_app_enabled BOOLEAN DEFAULT true,
  type_preferences JSONB DEFAULT '{}'::jsonb,
  frequency_preferences JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS user_roles (
  id INTEGER NOT NULL DEFAULT nextval('user_roles_id_seq'::regclass),
  user_id INTEGER NOT NULL,
  role_id INTEGER NOT NULL,
  tenant_id INTEGER NOT NULL,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER NOT NULL DEFAULT nextval('users_id_seq'::regclass),
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL,
  is_active BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  role_id INTEGER,
  tenant_id INTEGER,
  email_verified BOOLEAN DEFAULT false,
  email_verification_token VARCHAR(255),
  email_verification_expires TIMESTAMP WITHOUT TIME ZONE,
  password_reset_token VARCHAR(255),
  password_reset_expires TIMESTAMP WITHOUT TIME ZONE,
  is_system_super_user BOOLEAN NOT NULL DEFAULT false,
  last_login TIMESTAMP WITHOUT TIME ZONE,
  avatar_url TEXT,
  two_factor_secret TEXT,
  two_factor_enabled BOOLEAN DEFAULT false,
  two_factor_verified BOOLEAN DEFAULT false,
  two_factor_backup_codes TEXT
);

CREATE TABLE IF NOT EXISTS volunteer_schedules (
  id INTEGER NOT NULL DEFAULT nextval('volunteer_schedules_id_seq'::regclass),
  event_id INTEGER,
  ministry_id INTEGER,
  member_id INTEGER,
  role VARCHAR(100) NOT NULL,
  shift_start TIMESTAMP WITHOUT TIME ZONE NOT NULL,
  shift_end TIMESTAMP WITHOUT TIME ZONE NOT NULL,
  status VARCHAR(50) DEFAULT 'scheduled'::character varying,
  notes TEXT,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

