-- ============================================================================
-- Test Migration: Add Test User
-- ============================================================================
-- This is a test migration to verify the database management console migration functionality.
-- It adds a test user that can be used for testing purposes.
--
-- User Details:
--   Email: testuser@example.com
--   Password: Admin@123 (same as default admin - for testing only)
--   Full Name: Test User
--   Role: member
--   Tenant: Will be assigned to first active tenant if available
-- ============================================================================

-- Insert test user if it doesn't already exist
-- Password: Admin@123 (hash: $2a$10$rZ8kVpZ.xY3qV5nQzN5wGeXH0qF3lLm.vRb0FzM8YwXjGzF3fHCmG)
INSERT INTO users (
  email,
  password_hash,
  full_name,
  role,
  is_active,
  email_verified,
  tenant_id
)
SELECT
  'testuser@example.com',
  '$2a$10$rZ8kVpZ.xY3qV5nQzN5wGeXH0qF3lLm.vRb0FzM8YwXjGzF3fHCmG',
  'Test User',
  'member',
  true,
  true,
  (SELECT id FROM tenants WHERE is_active = true LIMIT 1)
WHERE NOT EXISTS (
  SELECT 1 FROM users WHERE email = 'testuser@example.com'
);

-- ============================================================================
-- Migration Notes:
-- ============================================================================
-- This migration is idempotent - it can be run multiple times safely.
-- The test user will only be created if it doesn't already exist.
-- 
-- After running this migration:
-- 1. Log in with email: testuser@example.com
-- 2. Password: Admin@123 (same as default admin - for testing only)
-- 3. If user has no tenant_id, you may need to assign one manually
-- 4. Change password after first login for security
-- ============================================================================

