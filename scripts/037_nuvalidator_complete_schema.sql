-- ============================================================================
-- NuValidator Complete Schema Migration
-- ============================================================================
-- This script creates the complete database schema for NuValidator, a 
-- multi-tenant product validation platform.
--
-- This schema replaces the ChurchMGT schema with a focused product validation
-- system where:
-- 1. Tenants can register and manage their products
-- 2. Each product can have validation data (interviews, form submissions)
-- 3. All data is tenant-scoped for security and isolation
-- 4. System super users can manage all tenants
-- ============================================================================

-- ============================================================================
-- Core System Tables
-- ============================================================================

-- Tenants Table (Multi-tenancy foundation)
-- Note: approved_by foreign key will be added after users table is created
CREATE TABLE IF NOT EXISTS tenants (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  subdomain VARCHAR(100) UNIQUE,
  is_active BOOLEAN DEFAULT true,
  approval_status VARCHAR(50) DEFAULT 'pending' 
    CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  approved_by INTEGER, -- Foreign key constraint added later
  approved_at TIMESTAMP,
  rejection_reason TEXT,
  organization_type VARCHAR(100),
  plan_type VARCHAR(50) 
    CHECK (plan_type IS NULL OR plan_type IN ('free', 'trial', 'paid')),
  subscription_status VARCHAR(50)
    CHECK (subscription_status IS NULL OR subscription_status IN ('active', 'cancelled', 'past_due', 'trialing')),
  trial_ends_at TIMESTAMP,
  deleted_at TIMESTAMP,
  settings JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_tenants_subdomain ON tenants(subdomain) WHERE subdomain IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_tenants_active ON tenants(is_active);
CREATE INDEX IF NOT EXISTS idx_tenants_approval_status ON tenants(approval_status);
CREATE INDEX IF NOT EXISTS idx_tenants_approved_by ON tenants(approved_by) WHERE approved_by IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_tenants_plan_type ON tenants(plan_type) WHERE plan_type IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_tenants_subscription_status ON tenants(subscription_status) WHERE subscription_status IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_tenants_deleted_at ON tenants(deleted_at) WHERE deleted_at IS NOT NULL;

-- Users Table (Authentication & Authorization)
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  tenant_id INTEGER REFERENCES tenants(id),
  is_system_super_user BOOLEAN DEFAULT false NOT NULL,
  is_active BOOLEAN DEFAULT true,
  email_verified BOOLEAN DEFAULT false,
  email_verification_token VARCHAR(255),
  email_verification_expires TIMESTAMP,
  two_factor_enabled BOOLEAN DEFAULT false,
  two_factor_secret VARCHAR(255),
  avatar_url VARCHAR(500),
  last_login TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_tenant_id ON users(tenant_id);
CREATE INDEX IF NOT EXISTS idx_users_system_super_user ON users(is_system_super_user) WHERE is_system_super_user = true;
CREATE INDEX IF NOT EXISTS idx_users_is_active ON users(is_active);

-- Roles Table (System-wide role definitions)
CREATE TABLE IF NOT EXISTS roles (
  id SERIAL PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  description TEXT,
  is_system_role BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert default system roles
INSERT INTO roles (name, description, is_system_role) VALUES
  ('admin', 'System administrator with full access', true),
  ('finance_manager', 'Manages financial operations and reports', true),
  ('treasurer', 'Handles financial transactions and approvals', true),
  ('member', 'Regular member with basic access', true)
ON CONFLICT (name) DO NOTHING;

-- User Roles Junction Table (Tenant-scoped role assignments)
CREATE TABLE IF NOT EXISTS user_roles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_id INTEGER NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, role_id, tenant_id)
);

CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_tenant_id ON user_roles(tenant_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_role_id ON user_roles(role_id);

-- Sessions Table (Authentication sessions)
CREATE TABLE IF NOT EXISTS sessions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  session_token VARCHAR(255) UNIQUE NOT NULL,
  tenant_id INTEGER REFERENCES tenants(id),
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(session_token);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_tenant_id ON sessions(tenant_id);

-- Add foreign key constraint for tenants.approved_by now that users table exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'tenants_approved_by_fkey'
  ) THEN
    ALTER TABLE tenants 
    ADD CONSTRAINT tenants_approved_by_fkey 
    FOREIGN KEY (approved_by) REFERENCES users(id);
  END IF;
END $$;

-- ============================================================================
-- Products Tables (Tenant-scoped products)
-- ============================================================================

-- Products Table
CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL,
  description TEXT,
  tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  status VARCHAR(50) DEFAULT 'active' CHECK (status IN ('active', 'archived', 'draft')),
  created_by INTEGER REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(tenant_id, name),
  UNIQUE(tenant_id, slug)
);

CREATE INDEX IF NOT EXISTS idx_products_slug ON products(slug);
CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);
CREATE INDEX IF NOT EXISTS idx_products_tenant_id ON products(tenant_id);

-- ============================================================================
-- Validation Tables (Product-scoped validation data)
-- ============================================================================

-- Customer Interviews Table
CREATE TABLE IF NOT EXISTS customer_interviews (
  id SERIAL PRIMARY KEY,
  interview_type VARCHAR(50) NOT NULL CHECK (interview_type IN ('one_on_one', 'online_form')),
  interviewee_name VARCHAR(255),
  interviewee_email VARCHAR(255),
  interviewee_role VARCHAR(100) CHECK (interviewee_role IN ('pastor', 'administrator', 'treasurer', 'board_member', 'other')),
  organization_name VARCHAR(255),
  organization_size VARCHAR(50) CHECK (organization_size IN ('<50', '50-100', '100-250', '250-500', '500+')),
  location VARCHAR(255),
  interview_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  interviewer_id INTEGER REFERENCES users(id),
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  status VARCHAR(50) DEFAULT 'completed' CHECK (status IN ('scheduled', 'completed', 'cancelled', 'no_show')),
  notes TEXT,
  validation_score INTEGER CHECK (validation_score >= 0 AND validation_score <= 10),
  commitment_level VARCHAR(50) CHECK (commitment_level IN ('none', 'low', 'medium', 'high')),
  early_launch_interest BOOLEAN DEFAULT false,
  early_launch_email VARCHAR(255),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_customer_interviews_interviewer ON customer_interviews(interviewer_id);
CREATE INDEX IF NOT EXISTS idx_customer_interviews_date ON customer_interviews(interview_date);
CREATE INDEX IF NOT EXISTS idx_customer_interviews_status ON customer_interviews(status);
CREATE INDEX IF NOT EXISTS idx_customer_interviews_product ON customer_interviews(product_id);
CREATE INDEX IF NOT EXISTS idx_customer_interviews_early_launch 
  ON customer_interviews(early_launch_interest) WHERE early_launch_interest = true;

-- Interview Responses Table
CREATE TABLE IF NOT EXISTS interview_responses (
  id SERIAL PRIMARY KEY,
  interview_id INTEGER NOT NULL REFERENCES customer_interviews(id) ON DELETE CASCADE,
  question_category VARCHAR(100) NOT NULL,
  question_text TEXT NOT NULL,
  response_text TEXT,
  response_type VARCHAR(50) CHECK (response_type IN ('text', 'select', 'multi_select', 'number', 'date')),
  response_value JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_interview_responses_interview ON interview_responses(interview_id);

-- Interview Pain Points Table
CREATE TABLE IF NOT EXISTS interview_pain_points (
  id SERIAL PRIMARY KEY,
  interview_id INTEGER NOT NULL REFERENCES customer_interviews(id) ON DELETE CASCADE,
  pain_point_description TEXT NOT NULL,
  specific_example TEXT,
  frequency VARCHAR(50) CHECK (frequency IN ('daily', 'weekly', 'monthly', 'occasionally')),
  impact VARCHAR(50) CHECK (impact IN ('low', 'medium', 'high', 'critical')),
  emotional_language TEXT,
  workarounds_created TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_interview_pain_points_interview ON interview_pain_points(interview_id);

-- Interview Current Solutions Table
CREATE TABLE IF NOT EXISTS interview_current_solutions (
  id SERIAL PRIMARY KEY,
  interview_id INTEGER NOT NULL REFERENCES customer_interviews(id) ON DELETE CASCADE,
  solution_type VARCHAR(100) NOT NULL,
  tool_name VARCHAR(255),
  what_they_like TEXT,
  what_they_hate TEXT,
  why_they_chose_it TEXT,
  why_they_stay TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_interview_current_solutions_interview ON interview_current_solutions(interview_id);

-- Interview Quotes Table
CREATE TABLE IF NOT EXISTS interview_quotes (
  id SERIAL PRIMARY KEY,
  interview_id INTEGER NOT NULL REFERENCES customer_interviews(id) ON DELETE CASCADE,
  quote_text TEXT NOT NULL,
  context TEXT,
  category VARCHAR(100),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_interview_quotes_interview ON interview_quotes(interview_id);

-- Interview Follow-ups Table
CREATE TABLE IF NOT EXISTS interview_follow_ups (
  id SERIAL PRIMARY KEY,
  interview_id INTEGER NOT NULL REFERENCES customer_interviews(id) ON DELETE CASCADE,
  action_type VARCHAR(100) NOT NULL,
  action_description TEXT,
  due_date DATE,
  completed BOOLEAN DEFAULT FALSE,
  completed_at TIMESTAMP WITH TIME ZONE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_interview_follow_ups_interview ON interview_follow_ups(interview_id);
CREATE INDEX IF NOT EXISTS idx_interview_follow_ups_completed ON interview_follow_ups(completed);

-- Online Form Submissions Table
CREATE TABLE IF NOT EXISTS online_form_submissions (
  id SERIAL PRIMARY KEY,
  form_type VARCHAR(50) NOT NULL CHECK (form_type IN ('pastor', 'administrator', 'treasurer')),
  submitter_name VARCHAR(255),
  submitter_email VARCHAR(255),
  submitter_role VARCHAR(100),
  organization_name VARCHAR(255),
  organization_size VARCHAR(50),
  location VARCHAR(255),
  responses JSONB NOT NULL,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  status VARCHAR(50) DEFAULT 'submitted' CHECK (status IN ('submitted', 'reviewed', 'followed_up', 'archived')),
  reviewed_by INTEGER REFERENCES users(id),
  reviewed_at TIMESTAMP WITH TIME ZONE,
  notes TEXT,
  early_launch_interest BOOLEAN DEFAULT FALSE,
  early_launch_email VARCHAR(255),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_online_form_submissions_status ON online_form_submissions(status);
CREATE INDEX IF NOT EXISTS idx_online_form_submissions_type ON online_form_submissions(form_type);
CREATE INDEX IF NOT EXISTS idx_online_form_submissions_product ON online_form_submissions(product_id);
CREATE INDEX IF NOT EXISTS idx_online_form_submissions_early_launch 
  ON online_form_submissions(early_launch_interest) WHERE early_launch_interest = TRUE;

-- Submission Follow-ups Table
CREATE TABLE IF NOT EXISTS submission_follow_ups (
  id SERIAL PRIMARY KEY,
  submission_id INTEGER NOT NULL REFERENCES online_form_submissions(id) ON DELETE CASCADE,
  action_type VARCHAR(100) NOT NULL,
  action_description TEXT,
  due_date DATE,
  completed BOOLEAN DEFAULT FALSE,
  completed_at TIMESTAMP WITH TIME ZONE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_submission_follow_ups_submission_id ON submission_follow_ups(submission_id);
CREATE INDEX IF NOT EXISTS idx_submission_follow_ups_completed ON submission_follow_ups(completed);

-- Validation Insights Table
CREATE TABLE IF NOT EXISTS validation_insights (
  id SERIAL PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  insight_type VARCHAR(100) NOT NULL,
  category VARCHAR(100),
  title VARCHAR(255) NOT NULL,
  description TEXT,
  frequency INTEGER DEFAULT 0,
  severity VARCHAR(50) CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  validation_status VARCHAR(50) DEFAULT 'pending' CHECK (validation_status IN ('pending', 'validated', 'invalidated')),
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_validation_insights_type ON validation_insights(insight_type);
CREATE INDEX IF NOT EXISTS idx_validation_insights_category ON validation_insights(category);
CREATE INDEX IF NOT EXISTS idx_validation_insights_product ON validation_insights(product_id);

-- Early Launch List View (combines interviews and submissions)
CREATE OR REPLACE VIEW early_launch_list AS
SELECT 
  id,
  COALESCE(interviewee_name, 'Unnamed') as submitter_name,
  COALESCE(early_launch_email, interviewee_email) as contact_email,
  interviewee_role as submitter_role,
  organization_name,
  organization_size,
  location,
  'interview' as form_type,
  created_at,
  'completed' as status,
  product_id
FROM customer_interviews
WHERE early_launch_interest = true

UNION ALL

SELECT 
  id,
  COALESCE(submitter_name, 'Anonymous') as submitter_name,
  COALESCE(early_launch_email, submitter_email) as contact_email,
  submitter_role,
  organization_name,
  organization_size,
  location,
  form_type::text as form_type,
  created_at,
  status,
  product_id
FROM online_form_submissions
WHERE early_launch_interest = true;

-- Platform Launch Settings Table (for product launch announcements)
-- One launch setting per product
CREATE TABLE IF NOT EXISTS platform_launch_settings (
  id SERIAL PRIMARY KEY,
  product_id INTEGER NOT NULL UNIQUE REFERENCES products(id) ON DELETE CASCADE,
  launch_date TIMESTAMP,
  launch_announcement_sent BOOLEAN DEFAULT false,
  announcement_sent_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_platform_launch_settings_product ON platform_launch_settings(product_id);

-- ============================================================================
-- System Configuration Tables
-- ============================================================================

-- System Settings Table (Tenant-scoped or platform-wide)
CREATE TABLE IF NOT EXISTS system_settings (
  id SERIAL PRIMARY KEY,
  tenant_id INTEGER REFERENCES tenants(id),
  currency VARCHAR(10) DEFAULT 'USD',
  timezone VARCHAR(100) DEFAULT 'UTC',
  date_format VARCHAR(50) DEFAULT 'YYYY-MM-DD',
  settings JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_system_settings_tenant_id ON system_settings(tenant_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_system_settings_tenant_unique 
  ON system_settings(tenant_id) WHERE tenant_id IS NOT NULL;

-- ============================================================================
-- Audit & Logging Tables
-- ============================================================================

-- Platform Audit Logs Table (Platform-level actions by system super users)
CREATE TABLE IF NOT EXISTS platform_audit_logs (
  id SERIAL PRIMARY KEY,
  system_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(255) NOT NULL,
  target_type VARCHAR(100) NOT NULL,
  target_id INTEGER,
  old_values JSONB,
  new_values JSONB,
  ip_address VARCHAR(50),
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_platform_audit_logs_system_user_id ON platform_audit_logs(system_user_id);
CREATE INDEX IF NOT EXISTS idx_platform_audit_logs_target ON platform_audit_logs(target_type, target_id);
CREATE INDEX IF NOT EXISTS idx_platform_audit_logs_action ON platform_audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_platform_audit_logs_created_at ON platform_audit_logs(created_at DESC);

-- Database Migrations Storage Table (for serverless compatibility)
CREATE TABLE IF NOT EXISTS database_migrations (
  id SERIAL PRIMARY KEY,
  filename VARCHAR(255) NOT NULL UNIQUE,
  original_filename VARCHAR(255),
  content TEXT NOT NULL,
  version INTEGER,
  description TEXT,
  file_size INTEGER,
  uploaded_by INTEGER REFERENCES users(id),
  uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_database_migrations_filename ON database_migrations(filename);
CREATE INDEX IF NOT EXISTS idx_database_migrations_version ON database_migrations(version);

-- ============================================================================
-- Trigger Functions
-- ============================================================================

-- Updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Products updated_at trigger
CREATE TRIGGER update_products_updated_at
  BEFORE UPDATE ON products
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Tenants updated_at trigger
CREATE TRIGGER update_tenants_updated_at
  BEFORE UPDATE ON tenants
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Roles updated_at trigger
CREATE TRIGGER update_roles_updated_at
  BEFORE UPDATE ON roles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Customer interviews updated_at trigger
CREATE TRIGGER update_customer_interviews_updated_at
  BEFORE UPDATE ON customer_interviews
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Interview follow-ups updated_at trigger
CREATE TRIGGER update_interview_follow_ups_updated_at
  BEFORE UPDATE ON interview_follow_ups
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Online form submissions updated_at trigger
CREATE TRIGGER update_online_form_submissions_updated_at
  BEFORE UPDATE ON online_form_submissions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Submission follow-ups updated_at trigger
CREATE TRIGGER update_submission_follow_ups_updated_at
  BEFORE UPDATE ON submission_follow_ups
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Validation insights updated_at trigger
CREATE TRIGGER update_validation_insights_updated_at
  BEFORE UPDATE ON validation_insights
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- Comments & Documentation
-- ============================================================================

COMMENT ON TABLE tenants IS 'Multi-tenant organizations using NuValidator';
COMMENT ON TABLE products IS 'Products created by tenants for validation. Tenant-scoped.';
COMMENT ON TABLE customer_interviews IS 'One-on-one customer interviews for product validation. Product-scoped.';
COMMENT ON TABLE online_form_submissions IS 'Online form submissions for product validation. Product-scoped.';
COMMENT ON TABLE validation_insights IS 'Aggregated insights and patterns from validation data. Product-scoped.';
COMMENT ON VIEW early_launch_list IS 'Unified view of early launch interest from interviews and form submissions';
COMMENT ON COLUMN users.is_system_super_user IS 'Platform-level super user who can manage all tenants. Bypasses tenant scoping.';
COMMENT ON COLUMN products.tenant_id IS 'The tenant that owns this product. Products are tenant-scoped.';
COMMENT ON COLUMN customer_interviews.product_id IS 'The product being validated. All validation data is product-scoped.';
COMMENT ON COLUMN online_form_submissions.product_id IS 'The product being validated. All validation data is product-scoped.';

-- ============================================================================
-- Migration Complete
-- ============================================================================
-- This schema creates a clean foundation for NuValidator with:
-- - Multi-tenant architecture (tenants table)
-- - Tenant-scoped products (products table with tenant_id)
-- - Product-scoped validation data (interviews, submissions, insights)
-- - System super user support (users.is_system_super_user)
-- - Platform-level audit logging (platform_audit_logs)
-- - All necessary indexes and constraints for performance and data integrity
-- ============================================================================
