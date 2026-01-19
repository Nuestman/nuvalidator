-- ============================================================================
-- Seed Platform Admin User (SQL Version)
-- ============================================================================
-- This script creates a platform admin user (system super user)
-- Email: platformadmin@churchmgt.com
-- Full Name: Platform Admin
-- 
-- IMPORTANT NOTES:
-- 1. RECOMMENDED: Use the TypeScript script instead for proper password hashing:
--      npx tsx scripts/023_seed_platform_admin.ts
--
-- 2. If using this SQL script, you MUST generate your own password hash first:
--      npx tsx -e "import bcrypt from 'bcryptjs'; bcrypt.hash('YourPassword', 10).then(console.log)"
--    Then replace the password_hash value below with the generated hash.
--
-- 3. Default password in TypeScript script: PlatformAdmin@123
--    CHANGE PASSWORD AFTER FIRST LOGIN!
-- ============================================================================

-- Insert or update platform admin user
-- If user exists, update to ensure it's a platform admin
-- If user doesn't exist, create new platform admin

-- Try to insert with ID = 1, but if ID conflict, update by email instead
INSERT INTO users (
  email, 
  password_hash, 
  full_name, 
  role, 
  is_active, 
  email_verified, 
  is_system_super_user,
  tenant_id
)
VALUES (
  'platformadmin@churchmgt.com',
  '$2b$10$1gTjDihL.6kxUV.qI3eGE.YabQo.WJ3.m5SSDZYLKg.WUDMAEEgNy',
  'Platform Admin',
  'admin',
  true,
  true,
  true,
  NULL
)
ON CONFLICT (email) DO UPDATE
SET 
  password_hash = EXCLUDED.password_hash,
  full_name = EXCLUDED.full_name,
  role = EXCLUDED.role,
  is_active = EXCLUDED.is_active,
  email_verified = EXCLUDED.email_verified,
  is_system_super_user = EXCLUDED.is_system_super_user,
  tenant_id = EXCLUDED.tenant_id,
  updated_at = NOW();

-- If the above doesn't work because user with different ID exists, update by email
UPDATE users
SET 
  password_hash = '$2b$10$1gTjDihL.6kxUV.qI3eGE.YabQo.WJ3.m5SSDZYLKg.WUDMAEEgNy',
  full_name = 'Platform Admin',
  role = 'admin',
  is_active = true,
  email_verified = true,
  is_system_super_user = true,
  tenant_id = NULL,
  updated_at = NOW()
WHERE email = 'platformadmin@churchmgt.com' AND (is_system_super_user IS NULL OR is_system_super_user = false);

-- Alternative: Update existing user by email if ID conflict doesn't work
-- UPDATE users
-- SET 
--   password_hash = '$2a$10$rZ8kVpZ.xY3qV5nQzN5wGeXH0qF3lLm.vRb0FzM8YwXjGzF3fHCmG',
--   full_name = 'Platform Admin',
--   role = 'admin',
--   is_active = true,
--   email_verified = true,
--   is_system_super_user = true,
--   tenant_id = NULL,
--   updated_at = NOW()
-- WHERE email = 'platformadmin@churchmgt.com';

-- ============================================================================
-- Verification Query
-- ============================================================================
-- Run this to verify the platform admin was created:
-- SELECT id, email, full_name, is_system_super_user, is_active, email_verified, tenant_id
-- FROM users
-- WHERE email = 'platformadmin@churchmgt.com';
-- ============================================================================

