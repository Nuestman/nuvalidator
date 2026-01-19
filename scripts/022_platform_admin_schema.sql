-- ============================================================================
-- Platform Admin & System Super User Schema Migration
-- ============================================================================
-- This migration implements:
-- 1. System Super User role (platform-level, bypasses tenant scoping)
-- 2. Tenant approval workflow
-- 3. SaaS-level metadata (preparation for subscriptions)
-- 4. Platform audit logging (separate from tenant audit logs)
-- ============================================================================

-- ============================================================================
-- Step 1: Add System Super User Flag to Users Table
-- ============================================================================
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='users' AND column_name='is_system_super_user'
  ) THEN
    ALTER TABLE users ADD COLUMN is_system_super_user BOOLEAN DEFAULT false NOT NULL;
    CREATE INDEX IF NOT EXISTS idx_users_system_super_user ON users(is_system_super_user) WHERE is_system_super_user = true;
    COMMENT ON COLUMN users.is_system_super_user IS 'Platform-level super user who can manage all tenants. Bypasses tenant scoping.';
  END IF;
END $$;

-- ============================================================================
-- Step 2: Add Tenant Approval and SaaS Metadata Fields to Tenants Table
-- ============================================================================
DO $$ 
BEGIN
  -- Approval status
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='tenants' AND column_name='approval_status'
  ) THEN
    ALTER TABLE tenants ADD COLUMN approval_status VARCHAR(50) DEFAULT 'pending' 
      CHECK (approval_status IN ('pending', 'approved', 'rejected'));
    COMMENT ON COLUMN tenants.approval_status IS 'Tenant approval status: pending, approved, or rejected';
  END IF;

  -- Approved by (system user who approved)
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='tenants' AND column_name='approved_by'
  ) THEN
    ALTER TABLE tenants ADD COLUMN approved_by INTEGER REFERENCES users(id);
    COMMENT ON COLUMN tenants.approved_by IS 'System super user who approved this tenant';
  END IF;

  -- Approved at timestamp
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='tenants' AND column_name='approved_at'
  ) THEN
    ALTER TABLE tenants ADD COLUMN approved_at TIMESTAMP;
    COMMENT ON COLUMN tenants.approved_at IS 'Timestamp when tenant was approved';
  END IF;

  -- Rejection reason (optional)
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='tenants' AND column_name='rejection_reason'
  ) THEN
    ALTER TABLE tenants ADD COLUMN rejection_reason TEXT;
    COMMENT ON COLUMN tenants.rejection_reason IS 'Reason for rejection if tenant was rejected';
  END IF;

  -- Organization type (church, NGO, etc.)
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='tenants' AND column_name='organization_type'
  ) THEN
    ALTER TABLE tenants ADD COLUMN organization_type VARCHAR(100);
    COMMENT ON COLUMN tenants.organization_type IS 'Type of organization (church, NGO, etc.)';
  END IF;

  -- SaaS Metadata Fields (for future subscription support)
  -- Plan type (free, trial, paid)
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='tenants' AND column_name='plan_type'
  ) THEN
    ALTER TABLE tenants ADD COLUMN plan_type VARCHAR(50) 
      CHECK (plan_type IS NULL OR plan_type IN ('free', 'trial', 'paid'));
    COMMENT ON COLUMN tenants.plan_type IS 'Subscription plan type (nullable until subscriptions are implemented)';
  END IF;

  -- Subscription status
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='tenants' AND column_name='subscription_status'
  ) THEN
    ALTER TABLE tenants ADD COLUMN subscription_status VARCHAR(50)
      CHECK (subscription_status IS NULL OR subscription_status IN ('active', 'cancelled', 'past_due', 'trialing'));
    COMMENT ON COLUMN tenants.subscription_status IS 'Subscription status (nullable until subscriptions are implemented)';
  END IF;

  -- Trial ends at
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='tenants' AND column_name='trial_ends_at'
  ) THEN
    ALTER TABLE tenants ADD COLUMN trial_ends_at TIMESTAMP;
    COMMENT ON COLUMN tenants.trial_ends_at IS 'End date for trial period (if applicable)';
  END IF;

  -- Soft delete support
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='tenants' AND column_name='deleted_at'
  ) THEN
    ALTER TABLE tenants ADD COLUMN deleted_at TIMESTAMP;
    COMMENT ON COLUMN tenants.deleted_at IS 'Soft delete timestamp (null if not deleted)';
  END IF;
END $$;

-- Create indexes for tenant approval and SaaS fields
CREATE INDEX IF NOT EXISTS idx_tenants_approval_status ON tenants(approval_status);
CREATE INDEX IF NOT EXISTS idx_tenants_approved_by ON tenants(approved_by) WHERE approved_by IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_tenants_plan_type ON tenants(plan_type) WHERE plan_type IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_tenants_subscription_status ON tenants(subscription_status) WHERE subscription_status IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_tenants_deleted_at ON tenants(deleted_at) WHERE deleted_at IS NOT NULL;

-- ============================================================================
-- Step 3: Create Platform Audit Logs Table
-- ============================================================================
-- This is separate from tenant audit_logs - it tracks platform-level actions
CREATE TABLE IF NOT EXISTS platform_audit_logs (
  id SERIAL PRIMARY KEY,
  system_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(255) NOT NULL,
  target_type VARCHAR(100) NOT NULL, -- 'tenant', 'user', 'system', etc.
  target_id INTEGER, -- ID of the target (tenant_id, user_id, etc.)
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

COMMENT ON TABLE platform_audit_logs IS 'Audit logs for platform-level actions performed by system super users';
COMMENT ON COLUMN platform_audit_logs.system_user_id IS 'System super user who performed the action';
COMMENT ON COLUMN platform_audit_logs.target_type IS 'Type of entity affected (tenant, user, etc.)';
COMMENT ON COLUMN platform_audit_logs.target_id IS 'ID of the affected entity';

-- ============================================================================
-- Step 4: Update Existing Tenants
-- ============================================================================
-- Set all existing tenants to 'approved' status (grandfathering)
UPDATE tenants 
SET approval_status = 'approved', 
    is_active = true
WHERE approval_status IS NULL OR approval_status = 'pending';

-- ============================================================================
-- Step 5: Migration Notes
-- ============================================================================
-- After running this migration:
-- 1. Create at least one system super user:
--    Option A (Recommended): Run the seed script:
--      npx tsx scripts/023_seed_platform_admin.ts
--    
--    Option B (Manual SQL): Create manually with proper password hash:
--      UPDATE users SET is_system_super_user = true WHERE email = 'platformadmin@churchmgt.com';
--      OR insert new user with is_system_super_user = true
-- 2. System super users bypass tenant scoping in getCurrentUser()
-- 3. Platform admin routes should check is_system_super_user flag
-- 4. All platform admin actions should log to platform_audit_logs
-- ============================================================================

