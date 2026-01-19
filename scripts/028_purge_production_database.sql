-- ============================================================================
-- DANGER: Production Database Purge Script (SQL Version)
-- ============================================================================
-- WARNING: This is a destructive operation that cannot be undone!
-- Only run this if you are absolutely sure you want to delete all data.
-- 
-- Usage:
--   psql $DATABASE_URL -f scripts/028_purge_production_database.sql
--   OR
--   npx tsx scripts/run-migration.ts scripts/028_purge_production_database.sql
-- 
-- This script:
-- 1. Drops all tables in the correct order (CASCADE handles foreign keys)
-- 2. Drops all sequences
-- 3. Drops all functions
-- 4. Cleans up any remaining database objects
-- 
-- IMPORTANT: Make sure DATABASE_URL points to the correct database!
-- ============================================================================

-- ============================================================================
-- Safety Check: Require explicit confirmation
-- ============================================================================
-- This script should be run with explicit confirmation
-- Uncomment the line below to enable safety check (requires manual intervention)
-- DO $$ BEGIN RAISE EXCEPTION 'Safety check: Please review and manually enable this script'; END $$;

-- ============================================================================
-- Step 1: Drop all tables in dependency order
-- ============================================================================
-- Tables are dropped with CASCADE to handle foreign key dependencies
-- Order: Child tables (with foreign keys) -> Parent tables -> Independent tables

-- Level 1: Most dependent tables
DROP TABLE IF EXISTS event_attendance CASCADE;
DROP TABLE IF EXISTS volunteer_schedules CASCADE;
DROP TABLE IF EXISTS ministry_members CASCADE;
DROP TABLE IF EXISTS prayer_responses CASCADE;
DROP TABLE IF EXISTS expense_transactions CASCADE;
DROP TABLE IF EXISTS income_transactions CASCADE;
DROP TABLE IF EXISTS budgets CASCADE;

-- Level 2: Notification system tables
DROP TABLE IF EXISTS notifications CASCADE;
DROP TABLE IF EXISTS notification_logs CASCADE;
DROP TABLE IF EXISTS user_notification_preferences CASCADE;
DROP TABLE IF EXISTS notification_templates CASCADE;
DROP TABLE IF EXISTS tenant_notification_settings CASCADE;

-- Level 3: Tenant-dependent content tables
DROP TABLE IF EXISTS prayer_requests CASCADE;
DROP TABLE IF EXISTS events CASCADE;
DROP TABLE IF EXISTS announcements CASCADE;

-- Level 4: User and member dependent tables
DROP TABLE IF EXISTS members CASCADE;
DROP TABLE IF EXISTS sessions CASCADE;
DROP TABLE IF EXISTS user_roles CASCADE;

-- Level 5: Audit and platform tables
DROP TABLE IF EXISTS audit_logs CASCADE;
DROP TABLE IF EXISTS platform_audit_logs CASCADE;

-- Level 6: Core entity tables
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS ministries CASCADE;

-- Level 7: Category and configuration tables
DROP TABLE IF EXISTS expense_categories CASCADE;
DROP TABLE IF EXISTS income_categories CASCADE;
DROP TABLE IF EXISTS prayer_categories CASCADE;
DROP TABLE IF EXISTS announcement_categories CASCADE;
DROP TABLE IF EXISTS event_types CASCADE;
DROP TABLE IF EXISTS roles CASCADE;

-- Level 8: Settings and tenant tables
DROP TABLE IF EXISTS system_settings CASCADE;
DROP TABLE IF EXISTS tenants CASCADE;

-- ============================================================================
-- Step 2: Drop any remaining tables (catch-all)
-- ============================================================================
-- This will drop any tables that weren't in our list
DO $$ 
DECLARE
    r RECORD;
BEGIN
    FOR r IN (SELECT tablename FROM pg_tables WHERE schemaname = 'public') 
    LOOP
        EXECUTE 'DROP TABLE IF EXISTS ' || quote_ident(r.tablename) || ' CASCADE';
        RAISE NOTICE 'Dropped table: %', r.tablename;
    END LOOP;
END $$;

-- ============================================================================
-- Step 3: Drop sequences (if any remain)
-- ============================================================================
DO $$ 
DECLARE
    r RECORD;
BEGIN
    FOR r IN (SELECT sequence_name FROM information_schema.sequences WHERE sequence_schema = 'public') 
    LOOP
        EXECUTE 'DROP SEQUENCE IF EXISTS ' || quote_ident(r.sequence_name) || ' CASCADE';
        RAISE NOTICE 'Dropped sequence: %', r.sequence_name;
    END LOOP;
END $$;

-- ============================================================================
-- Step 4: Drop custom functions (if any)
-- ============================================================================
DROP FUNCTION IF EXISTS update_updated_at_column() CASCADE;

-- ============================================================================
-- Step 5: Final verification
-- ============================================================================
DO $$ 
DECLARE
    table_count INTEGER;
    sequence_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO table_count 
    FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_type = 'BASE TABLE';
    
    SELECT COUNT(*) INTO sequence_count 
    FROM information_schema.sequences 
    WHERE sequence_schema = 'public';
    
    IF table_count = 0 AND sequence_count = 0 THEN
        RAISE NOTICE '✅ SUCCESS: All tables and sequences have been purged';
    ELSE
        RAISE WARNING '⚠️  WARNING: % table(s) and % sequence(s) still exist', table_count, sequence_count;
    END IF;
END $$;

-- ============================================================================
-- Purge operation completed
-- ============================================================================

