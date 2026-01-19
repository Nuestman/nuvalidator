-- ============================================================================
-- Schema Column Checker
-- ============================================================================
-- This script checks what columns exist in users and tenants tables
-- Run this on both production and development to compare schemas
-- ============================================================================

-- Check users table columns
SELECT 
    'users' as table_name,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'users'
ORDER BY ordinal_position;

-- Check tenants table columns
SELECT 
    'tenants' as table_name,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'tenants'
ORDER BY ordinal_position;

-- Specific checks for columns we care about
SELECT 
    'CHECK: users.is_system_super_user' as check_name,
    EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'users' AND column_name = 'is_system_super_user'
    ) as exists_in_db;

SELECT 
    'CHECK: tenants.require_2fa' as check_name,
    EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'tenants' AND column_name = 'require_2fa'
    ) as exists_in_db;

SELECT 
    'CHECK: users.require_2fa' as check_name,
    EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'users' AND column_name = 'require_2fa'
    ) as exists_in_db,
    'WARNING: This should NOT exist' as note;



