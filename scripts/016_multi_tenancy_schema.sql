-- ============================================================================
-- Multi-Tenancy Migration: Strict Tenant Isolation with RBAC
-- ============================================================================
-- This migration implements strict multi-tenancy where:
-- 1. Each user belongs to exactly one tenant
-- 2. All tenant-specific data is isolated by tenant_id
-- 3. System-wide roles are shared across all tenants
-- 4. Users have roles specific to their tenant via user_roles table
-- ============================================================================

-- ============================================================================
-- Step 1: Create Tenants Table
-- ============================================================================
CREATE TABLE IF NOT EXISTS tenants (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  subdomain VARCHAR(100) UNIQUE, -- Optional: for subdomain-based tenant identification
  is_active BOOLEAN DEFAULT true,
  settings JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- Step 2: Create System-Wide Roles Table
-- ============================================================================
-- Note: This replaces the CHECK constraint on users.role
-- Roles are system-wide and shared across all tenants
CREATE TABLE IF NOT EXISTS roles (
  id SERIAL PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  description TEXT,
  is_system_role BOOLEAN DEFAULT false, -- System roles cannot be deleted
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

-- ============================================================================
-- Step 3: Create User-Roles Junction Table
-- ============================================================================
-- Links users to roles within their tenant
-- Note: If an old user_roles table exists (from migration 011), it will be dropped
-- The old table stored role definitions, the new one is a junction table
DO $$ 
BEGIN
  -- Check if old user_roles table exists with 'name' column (from migration 011)
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'user_roles' AND column_name = 'name'
  ) THEN
    -- Old structure exists, drop it (migration 011's user_roles becomes the 'roles' table)
    DROP TABLE IF EXISTS user_roles CASCADE;
  END IF;
  
  -- Create the new junction table
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.tables WHERE table_name = 'user_roles'
  ) THEN
    CREATE TABLE user_roles (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role_id INTEGER NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
      tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, role_id, tenant_id)
    );
  END IF;
END $$;

-- ============================================================================
-- Step 4: Add tenant_id to Users Table
-- ============================================================================
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='users' AND column_name='tenant_id'
  ) THEN
    ALTER TABLE users ADD COLUMN tenant_id INTEGER REFERENCES tenants(id);
    CREATE INDEX IF NOT EXISTS idx_users_tenant_id ON users(tenant_id);
  END IF;
END $$;

-- ============================================================================
-- Step 5: Add tenant_id to Sessions Table
-- ============================================================================
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='sessions' AND column_name='tenant_id'
  ) THEN
    ALTER TABLE sessions ADD COLUMN tenant_id INTEGER REFERENCES tenants(id);
    CREATE INDEX IF NOT EXISTS idx_sessions_tenant_id ON sessions(tenant_id);
  END IF;
END $$;

-- ============================================================================
-- Step 6: Add tenant_id to Tenant-Specific Tables
-- ============================================================================

-- Members table
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='members' AND column_name='tenant_id'
  ) THEN
    ALTER TABLE members ADD COLUMN tenant_id INTEGER REFERENCES tenants(id);
    CREATE INDEX IF NOT EXISTS idx_members_tenant_id ON members(tenant_id);
    -- Note: NOT NULL constraint will be added after data migration in 017_migrate_existing_data_to_tenants.ts
  END IF;
END $$;

-- Income Categories table
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='income_categories' AND column_name='tenant_id'
  ) THEN
    ALTER TABLE income_categories ADD COLUMN tenant_id INTEGER REFERENCES tenants(id);
    CREATE INDEX IF NOT EXISTS idx_income_categories_tenant_id ON income_categories(tenant_id);
    -- Remove unique constraint on name, make it unique per tenant
    ALTER TABLE income_categories DROP CONSTRAINT IF EXISTS income_categories_name_key;
    DROP INDEX IF EXISTS income_categories_name_key;
    CREATE UNIQUE INDEX IF NOT EXISTS idx_income_categories_tenant_name 
      ON income_categories(tenant_id, name) WHERE tenant_id IS NOT NULL;
  END IF;
END $$;

-- Expense Categories table
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='expense_categories' AND column_name='tenant_id'
  ) THEN
    ALTER TABLE expense_categories ADD COLUMN tenant_id INTEGER REFERENCES tenants(id);
    CREATE INDEX IF NOT EXISTS idx_expense_categories_tenant_id ON expense_categories(tenant_id);
    -- Remove unique constraint on name, make it unique per tenant
    ALTER TABLE expense_categories DROP CONSTRAINT IF EXISTS expense_categories_name_key;
    DROP INDEX IF EXISTS expense_categories_name_key;
    CREATE UNIQUE INDEX IF NOT EXISTS idx_expense_categories_tenant_name 
      ON expense_categories(tenant_id, name) WHERE tenant_id IS NOT NULL;
  END IF;
END $$;

-- Income Transactions table
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='income_transactions' AND column_name='tenant_id'
  ) THEN
    ALTER TABLE income_transactions ADD COLUMN tenant_id INTEGER REFERENCES tenants(id);
    CREATE INDEX IF NOT EXISTS idx_income_transactions_tenant_id ON income_transactions(tenant_id);
  END IF;
END $$;

-- Expense Transactions table
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='expense_transactions' AND column_name='tenant_id'
  ) THEN
    ALTER TABLE expense_transactions ADD COLUMN tenant_id INTEGER REFERENCES tenants(id);
    CREATE INDEX IF NOT EXISTS idx_expense_transactions_tenant_id ON expense_transactions(tenant_id);
  END IF;
END $$;

-- Budgets table
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='budgets' AND column_name='tenant_id'
  ) THEN
    ALTER TABLE budgets ADD COLUMN tenant_id INTEGER REFERENCES tenants(id);
    CREATE INDEX IF NOT EXISTS idx_budgets_tenant_id ON budgets(tenant_id);
    -- Update unique constraint to include tenant_id
    ALTER TABLE budgets DROP CONSTRAINT IF EXISTS budgets_fiscal_year_category_type_category_id_key;
    DROP INDEX IF EXISTS budgets_fiscal_year_category_type_category_id_key;
    CREATE UNIQUE INDEX IF NOT EXISTS idx_budgets_tenant_fiscal_category 
      ON budgets(tenant_id, fiscal_year, category_type, category_id) WHERE tenant_id IS NOT NULL;
  END IF;
END $$;

-- Ministries table
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='ministries' AND column_name='tenant_id'
  ) THEN
    ALTER TABLE ministries ADD COLUMN tenant_id INTEGER REFERENCES tenants(id);
    CREATE INDEX IF NOT EXISTS idx_ministries_tenant_id ON ministries(tenant_id);
    -- Remove unique constraint on name, make it unique per tenant
    ALTER TABLE ministries DROP CONSTRAINT IF EXISTS ministries_name_key;
    DROP INDEX IF EXISTS ministries_name_key;
    CREATE UNIQUE INDEX IF NOT EXISTS idx_ministries_tenant_name 
      ON ministries(tenant_id, name) WHERE tenant_id IS NOT NULL;
  END IF;
END $$;

-- Events table
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='events' AND column_name='tenant_id'
  ) THEN
    ALTER TABLE events ADD COLUMN tenant_id INTEGER REFERENCES tenants(id);
    CREATE INDEX IF NOT EXISTS idx_events_tenant_id ON events(tenant_id);
  END IF;
END $$;

-- Prayer Requests table
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='prayer_requests' AND column_name='tenant_id'
  ) THEN
    ALTER TABLE prayer_requests ADD COLUMN tenant_id INTEGER REFERENCES tenants(id);
    CREATE INDEX IF NOT EXISTS idx_prayer_requests_tenant_id ON prayer_requests(tenant_id);
  END IF;
END $$;

-- Announcements table
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='announcements' AND column_name='tenant_id'
  ) THEN
    ALTER TABLE announcements ADD COLUMN tenant_id INTEGER REFERENCES tenants(id);
    CREATE INDEX IF NOT EXISTS idx_announcements_tenant_id ON announcements(tenant_id);
  END IF;
END $$;

-- Audit Logs table
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='audit_logs' AND column_name='tenant_id'
  ) THEN
    ALTER TABLE audit_logs ADD COLUMN tenant_id INTEGER REFERENCES tenants(id);
    CREATE INDEX IF NOT EXISTS idx_audit_logs_tenant_id ON audit_logs(tenant_id);
  END IF;
END $$;

-- System Settings table - make tenant-aware
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='system_settings' AND column_name='tenant_id'
  ) THEN
    -- Remove the single_row constraint first
    ALTER TABLE system_settings DROP CONSTRAINT IF EXISTS single_row;
    ALTER TABLE system_settings DROP CONSTRAINT IF EXISTS system_settings_id_check;
    
    ALTER TABLE system_settings ADD COLUMN tenant_id INTEGER REFERENCES tenants(id);
    CREATE INDEX IF NOT EXISTS idx_system_settings_tenant_id ON system_settings(tenant_id);
    
    -- Note: NOT NULL constraint will be added after data migration
    -- Make tenant_id unique (one settings per tenant) - but allow NULL for now
    CREATE UNIQUE INDEX IF NOT EXISTS idx_system_settings_tenant_unique ON system_settings(tenant_id) WHERE tenant_id IS NOT NULL;
    
    -- Remove the id primary key constraint if it exists, and make id auto-increment normally
    ALTER TABLE system_settings ALTER COLUMN id DROP DEFAULT;
    DROP SEQUENCE IF EXISTS system_settings_id_seq;
  END IF;
END $$;

-- ============================================================================
-- Step 7: Update Unique Constraints for Tenant-Specific Tables
-- ============================================================================

-- Note: Some unique constraints (like names) need to be tenant-scoped
-- These are handled above in Step 6 for income_categories, expense_categories, ministries

-- ============================================================================
-- Step 8: Create Additional Indexes for Performance
-- ============================================================================

-- Create indexes on user_roles table (only if table exists and columns exist)
DO $$ 
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables WHERE table_name = 'user_roles'
  ) THEN
    IF EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'user_roles' AND column_name = 'user_id'
    ) THEN
      CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON user_roles(user_id);
    END IF;
    
    IF EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'user_roles' AND column_name = 'tenant_id'
    ) THEN
      CREATE INDEX IF NOT EXISTS idx_user_roles_tenant_id ON user_roles(tenant_id);
    END IF;
    
    IF EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'user_roles' AND column_name = 'role_id'
    ) THEN
      CREATE INDEX IF NOT EXISTS idx_user_roles_role_id ON user_roles(role_id);
    END IF;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_tenants_subdomain ON tenants(subdomain) WHERE subdomain IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_tenants_active ON tenants(is_active);

-- ============================================================================
-- Step 9: Create Trigger for updated_at on tenants and roles
-- ============================================================================

-- Function already exists from previous migrations, just add triggers if needed
DROP TRIGGER IF EXISTS update_tenants_updated_at ON tenants;
CREATE TRIGGER update_tenants_updated_at
    BEFORE UPDATE ON tenants
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_roles_updated_at ON roles;
CREATE TRIGGER update_roles_updated_at
    BEFORE UPDATE ON roles
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- Step 10: Migration Notes
-- ============================================================================
-- After running this migration:
-- 1. Create a default tenant for existing data
-- 2. Migrate existing users to have a tenant_id
-- 3. Migrate existing data to have tenant_id
-- 4. Update application code to use tenant-aware queries
-- 5. Migrate users from users.role to user_roles table
-- 
-- See migration script 017_migrate_existing_data_to_tenants.ts for data migration
-- ============================================================================

