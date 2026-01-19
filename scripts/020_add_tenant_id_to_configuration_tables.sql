-- Migration: Add tenant_id to Configuration Tables
-- This script adds tenant_id to prayer_categories, announcement_categories, and event_types
-- Run this if these columns are missing after running 016_multi_tenancy_schema.sql

-- ============================================================================
-- Step 1: Add tenant_id to prayer_categories
-- ============================================================================
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='prayer_categories' AND column_name='tenant_id'
  ) THEN
    ALTER TABLE prayer_categories ADD COLUMN tenant_id INTEGER REFERENCES tenants(id);
    CREATE INDEX IF NOT EXISTS idx_prayer_categories_tenant_id ON prayer_categories(tenant_id);
    -- Remove unique constraint on name, make it unique per tenant
    ALTER TABLE prayer_categories DROP CONSTRAINT IF EXISTS prayer_categories_name_key;
    DROP INDEX IF EXISTS prayer_categories_name_key;
    CREATE UNIQUE INDEX IF NOT EXISTS idx_prayer_categories_tenant_name 
      ON prayer_categories(tenant_id, name) WHERE tenant_id IS NOT NULL;
  END IF;
END $$;

-- ============================================================================
-- Step 2: Add tenant_id to announcement_categories
-- ============================================================================
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='announcement_categories' AND column_name='tenant_id'
  ) THEN
    ALTER TABLE announcement_categories ADD COLUMN tenant_id INTEGER REFERENCES tenants(id);
    CREATE INDEX IF NOT EXISTS idx_announcement_categories_tenant_id ON announcement_categories(tenant_id);
    -- Remove unique constraint on name, make it unique per tenant
    ALTER TABLE announcement_categories DROP CONSTRAINT IF EXISTS announcement_categories_name_key;
    DROP INDEX IF EXISTS announcement_categories_name_key;
    CREATE UNIQUE INDEX IF NOT EXISTS idx_announcement_categories_tenant_name 
      ON announcement_categories(tenant_id, name) WHERE tenant_id IS NOT NULL;
  END IF;
END $$;

-- ============================================================================
-- Step 3: Add tenant_id to event_types
-- ============================================================================
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='event_types' AND column_name='tenant_id'
  ) THEN
    ALTER TABLE event_types ADD COLUMN tenant_id INTEGER REFERENCES tenants(id);
    CREATE INDEX IF NOT EXISTS idx_event_types_tenant_id ON event_types(tenant_id);
    -- Remove unique constraint on name, make it unique per tenant
    ALTER TABLE event_types DROP CONSTRAINT IF EXISTS event_types_name_key;
    DROP INDEX IF EXISTS event_types_name_key;
    CREATE UNIQUE INDEX IF NOT EXISTS idx_event_types_tenant_name 
      ON event_types(tenant_id, name) WHERE tenant_id IS NOT NULL;
  END IF;
END $$;

-- ============================================================================
-- Migration Notes
-- ============================================================================
-- After running this migration:
-- 1. Existing categories will have tenant_id = NULL
-- 2. You may want to run a data migration script to assign existing categories to tenants
-- 3. When creating new categories, ensure tenant_id is always set
-- ============================================================================



