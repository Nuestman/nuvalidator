-- ============================================================================
-- Schema Reconciliation Migration
-- ============================================================================
-- This script reconciles schema differences between production and development
-- branches, specifically:
-- 1. Adds is_system_super_user to users table (if missing)
-- 2. Adds require_2fa to tenants table (if missing)
-- 3. Documents any unexpected columns that may exist
-- ============================================================================

-- ============================================================================
-- Step 1: Add is_system_super_user to users table (from migration 022)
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
    RAISE NOTICE 'Added is_system_super_user column to users table';
  ELSE
    RAISE NOTICE 'Column is_system_super_user already exists in users table';
  END IF;
END $$;

-- ============================================================================
-- Step 2: Add require_2fa to tenants table (from migration 026)
-- ============================================================================
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='tenants' AND column_name='require_2fa'
  ) THEN
    ALTER TABLE tenants ADD COLUMN require_2fa BOOLEAN DEFAULT false;
    COMMENT ON COLUMN tenants.require_2fa IS 'Whether this tenant requires 2FA for all users';
    RAISE NOTICE 'Added require_2fa column to tenants table';
  ELSE
    RAISE NOTICE 'Column require_2fa already exists in tenants table';
  END IF;
END $$;

-- ============================================================================
-- Step 3: Check for unexpected require_2fa column in users table
-- ============================================================================
-- This column should NOT exist in users table (2FA requirement is per-tenant, not per-user)
-- If it exists, it might have been added manually and should be reviewed
DO $$ 
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='users' AND column_name='require_2fa'
  ) THEN
    RAISE WARNING 'WARNING: users.require_2fa column exists but should not. This column is not part of the schema design. 2FA requirement is set per-tenant in tenants.require_2fa. Please review and consider removing this column.';
  ELSE
    RAISE NOTICE 'Confirmed: users.require_2fa does not exist (correct state)';
  END IF;
END $$;

-- ============================================================================
-- Step 4: Verify 2FA columns in users table (from migration 025)
-- ============================================================================
-- Ensure all 2FA-related columns exist in users table
DO $$ 
BEGIN
  -- Check two_factor_secret
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='users' AND column_name='two_factor_secret'
  ) THEN
    ALTER TABLE users ADD COLUMN two_factor_secret TEXT;
    COMMENT ON COLUMN users.two_factor_secret IS 'Base32-encoded TOTP secret for 2FA';
    RAISE NOTICE 'Added two_factor_secret column to users table';
  END IF;

  -- Check two_factor_enabled
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='users' AND column_name='two_factor_enabled'
  ) THEN
    ALTER TABLE users ADD COLUMN two_factor_enabled BOOLEAN DEFAULT false;
    CREATE INDEX IF NOT EXISTS idx_users_two_factor_enabled ON users(two_factor_enabled) WHERE two_factor_enabled = true;
    COMMENT ON COLUMN users.two_factor_enabled IS 'Whether 2FA is enabled for this user';
    RAISE NOTICE 'Added two_factor_enabled column to users table';
  END IF;

  -- Check two_factor_verified
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='users' AND column_name='two_factor_verified'
  ) THEN
    ALTER TABLE users ADD COLUMN two_factor_verified BOOLEAN DEFAULT false;
    COMMENT ON COLUMN users.two_factor_verified IS 'Whether 2FA setup has been verified (user confirmed it works)';
    RAISE NOTICE 'Added two_factor_verified column to users table';
  END IF;

  -- Check two_factor_backup_codes
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='users' AND column_name='two_factor_backup_codes'
  ) THEN
    ALTER TABLE users ADD COLUMN two_factor_backup_codes TEXT;
    COMMENT ON COLUMN users.two_factor_backup_codes IS 'JSON array of backup codes for account recovery';
    RAISE NOTICE 'Added two_factor_backup_codes column to users table';
  END IF;
END $$;

-- ============================================================================
-- Migration Complete
-- ============================================================================
-- After running this migration:
-- 1. Both production and development should have matching schemas
-- 2. All required columns should be present
-- 3. Check the NOTICE messages above to confirm what was added
-- ============================================================================





