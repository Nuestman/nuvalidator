-- ============================================================================
-- Schema Validation Script
-- ============================================================================
-- This script validates that all required columns exist in both users and tenants tables
-- Column ORDER doesn't matter - this only checks for presence
-- Run this on both production and development to confirm they match
-- ============================================================================

-- Check all required columns exist in users table
SELECT 
    'users table validation' as check_type,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'is_system_super_user') THEN '✓ is_system_super_user'
        ELSE '✗ MISSING: is_system_super_user'
    END as column_check
UNION ALL
SELECT 
    'users table validation',
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'two_factor_secret') THEN '✓ two_factor_secret'
        ELSE '✗ MISSING: two_factor_secret'
    END
UNION ALL
SELECT 
    'users table validation',
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'two_factor_enabled') THEN '✓ two_factor_enabled'
        ELSE '✗ MISSING: two_factor_enabled'
    END
UNION ALL
SELECT 
    'users table validation',
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'two_factor_verified') THEN '✓ two_factor_verified'
        ELSE '✗ MISSING: two_factor_verified'
    END
UNION ALL
SELECT 
    'users table validation',
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'two_factor_backup_codes') THEN '✓ two_factor_backup_codes'
        ELSE '✗ MISSING: two_factor_backup_codes'
    END
UNION ALL
SELECT 
    'users table validation',
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'avatar_url') THEN '✓ avatar_url'
        ELSE '✗ MISSING: avatar_url'
    END
UNION ALL
SELECT 
    'tenants table validation',
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenants' AND column_name = 'require_2fa') THEN '✓ require_2fa'
        ELSE '✗ MISSING: require_2fa'
    END
UNION ALL
SELECT 
    'tenants table validation',
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenants' AND column_name = 'approval_status') THEN '✓ approval_status'
        ELSE '✗ MISSING: approval_status'
    END
UNION ALL
SELECT 
    'tenants table validation',
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenants' AND column_name = 'approved_by') THEN '✓ approved_by'
        ELSE '✗ MISSING: approved_by'
    END
UNION ALL
SELECT 
    'tenants table validation',
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenants' AND column_name = 'approved_at') THEN '✓ approved_at'
        ELSE '✗ MISSING: approved_at'
    END;

-- Summary
SELECT 
    'SUMMARY' as check_type,
    COUNT(*) FILTER (WHERE column_name IN (
        'is_system_super_user', 'two_factor_secret', 'two_factor_enabled', 
        'two_factor_verified', 'two_factor_backup_codes', 'avatar_url'
    )) || ' required columns found in users table' as column_check
FROM information_schema.columns
WHERE table_name = 'users' AND table_schema = 'public'
UNION ALL
SELECT 
    'SUMMARY',
    COUNT(*) FILTER (WHERE column_name IN (
        'require_2fa', 'approval_status', 'approved_by', 'approved_at'
    )) || ' required columns found in tenants table'
FROM information_schema.columns
WHERE table_name = 'tenants' AND table_schema = 'public';

