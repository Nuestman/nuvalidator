-- Migration: Create Configuration Tables for System Settings
-- This script creates tables for managing system configurations:
-- - Prayer categories
-- - Announcement categories
-- - Event types
-- - User roles
-- And updates existing tables to use foreign keys instead of CHECK constraints

-- ============================================================================
-- Step 1: Create Configuration Tables
-- ============================================================================

-- Create Prayer Categories table
CREATE TABLE IF NOT EXISTS prayer_categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create Announcement Categories table
CREATE TABLE IF NOT EXISTS announcement_categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create Event Types table
CREATE TABLE IF NOT EXISTS event_types (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create User Roles table
CREATE TABLE IF NOT EXISTS user_roles (
  id SERIAL PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  description TEXT,
  permissions JSONB,
  is_active BOOLEAN DEFAULT true,
  is_system_role BOOLEAN DEFAULT false, -- System roles cannot be deleted
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- Step 2: Add updated_at columns to existing category tables
-- ============================================================================

-- Add updated_at to income_categories if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='income_categories' AND column_name='updated_at'
  ) THEN
    ALTER TABLE income_categories ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
  END IF;
END $$;

-- Add updated_at to expense_categories if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='expense_categories' AND column_name='updated_at'
  ) THEN
    ALTER TABLE expense_categories ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
  END IF;
END $$;

-- Add display_order and is_active default to income_categories if missing
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='income_categories' AND column_name='display_order'
  ) THEN
    ALTER TABLE income_categories ADD COLUMN display_order INTEGER DEFAULT 0;
  END IF;
END $$;

DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='expense_categories' AND column_name='display_order'
  ) THEN
    ALTER TABLE expense_categories ADD COLUMN display_order INTEGER DEFAULT 0;
  END IF;
END $$;

-- ============================================================================
-- Step 3: Insert Default Configuration Values
-- ============================================================================

-- Insert default prayer categories
INSERT INTO prayer_categories (name, description, display_order) VALUES
  ('health', 'Health and healing related prayers', 1),
  ('family', 'Family and relationship prayers', 2),
  ('financial', 'Financial needs and provision', 3),
  ('spiritual', 'Spiritual growth and development', 4),
  ('thanksgiving', 'Praise and thanksgiving', 5),
  ('other', 'Other prayer requests', 6)
ON CONFLICT (name) DO NOTHING;

-- Insert default announcement categories
INSERT INTO announcement_categories (name, description, display_order) VALUES
  ('general', 'General announcements and updates', 1),
  ('urgent', 'Urgent announcements requiring immediate attention', 2),
  ('event', 'Event-related announcements', 3),
  ('ministry', 'Ministry-specific announcements', 4),
  ('financial', 'Financial and giving-related announcements', 5)
ON CONFLICT (name) DO NOTHING;

-- Insert default event types
INSERT INTO event_types (name, description, display_order) VALUES
  ('service', 'Regular church services', 1),
  ('meeting', 'Meetings and gatherings', 2),
  ('conference', 'Conferences and seminars', 3),
  ('outreach', 'Outreach and evangelism events', 4),
  ('fellowship', 'Fellowship and social events', 5),
  ('other', 'Other types of events', 6)
ON CONFLICT (name) DO NOTHING;

-- Insert default user roles
INSERT INTO user_roles (name, description, is_system_role, display_order) VALUES
  ('admin', 'System administrator with full access', true, 1),
  ('finance_manager', 'Manages financial operations and reports', true, 2),
  ('treasurer', 'Handles financial transactions and approvals', true, 3),
  ('member', 'Regular member with basic access', true, 4)
ON CONFLICT (name) DO NOTHING;

-- ============================================================================
-- Step 4: Migrate Existing Data (if any) to Configuration Tables
-- ============================================================================

-- This step is handled by the inserts above which use ON CONFLICT DO NOTHING
-- If you need to migrate existing data from CHECK constraints, do it here

-- ============================================================================
-- Step 5: Update Existing Tables to Use Foreign Keys
-- ============================================================================

-- Note: We'll keep the existing CHECK constraints for now to maintain backward compatibility
-- The application will use the configuration tables for CRUD operations
-- When inserting/updating, we'll validate against the configuration tables

-- Add category_id foreign key column to prayer_requests if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='prayer_requests' AND column_name='category_id'
  ) THEN
    ALTER TABLE prayer_requests ADD COLUMN category_id INTEGER REFERENCES prayer_categories(id);
    
    -- Migrate existing category values to category_id
    UPDATE prayer_requests pr
    SET category_id = pc.id
    FROM prayer_categories pc
    WHERE pr.category = pc.name AND pr.category_id IS NULL;
  END IF;
END $$;

-- Add category_id foreign key column to announcements if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='announcements' AND column_name='category_id'
  ) THEN
    ALTER TABLE announcements ADD COLUMN category_id INTEGER REFERENCES announcement_categories(id);
    
    -- Migrate existing category values to category_id
    UPDATE announcements a
    SET category_id = ac.id
    FROM announcement_categories ac
    WHERE a.category = ac.name AND a.category_id IS NULL;
  END IF;
END $$;

-- Add event_type_id foreign key column to events if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='events' AND column_name='event_type_id'
  ) THEN
    ALTER TABLE events ADD COLUMN event_type_id INTEGER REFERENCES event_types(id);
    
    -- Migrate existing event_type values to event_type_id
    UPDATE events e
    SET event_type_id = et.id
    FROM event_types et
    WHERE e.event_type = et.name AND e.event_type_id IS NULL;
  END IF;
END $$;

-- Add role_id foreign key column to users if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='users' AND column_name='role_id'
  ) THEN
    ALTER TABLE users ADD COLUMN role_id INTEGER REFERENCES user_roles(id);
    
    -- Migrate existing role values to role_id
    UPDATE users u
    SET role_id = ur.id
    FROM user_roles ur
    WHERE u.role = ur.name AND u.role_id IS NULL;
  END IF;
END $$;

-- ============================================================================
-- Step 6: Create Indexes for Performance
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_prayer_categories_active ON prayer_categories(is_active, display_order);
CREATE INDEX IF NOT EXISTS idx_announcement_categories_active ON announcement_categories(is_active, display_order);
CREATE INDEX IF NOT EXISTS idx_event_types_active ON event_types(is_active, display_order);
CREATE INDEX IF NOT EXISTS idx_user_roles_active ON user_roles(is_active, display_order);
CREATE INDEX IF NOT EXISTS idx_prayer_requests_category_id ON prayer_requests(category_id);
CREATE INDEX IF NOT EXISTS idx_announcements_category_id ON announcements(category_id);
CREATE INDEX IF NOT EXISTS idx_events_event_type_id ON events(event_type_id);
CREATE INDEX IF NOT EXISTS idx_users_role_id ON users(role_id);

-- ============================================================================
-- Step 7: Create Triggers for updated_at Timestamps
-- ============================================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for all configuration tables
DROP TRIGGER IF EXISTS update_prayer_categories_updated_at ON prayer_categories;
CREATE TRIGGER update_prayer_categories_updated_at
    BEFORE UPDATE ON prayer_categories
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_announcement_categories_updated_at ON announcement_categories;
CREATE TRIGGER update_announcement_categories_updated_at
    BEFORE UPDATE ON announcement_categories
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_event_types_updated_at ON event_types;
CREATE TRIGGER update_event_types_updated_at
    BEFORE UPDATE ON event_types
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_user_roles_updated_at ON user_roles;
CREATE TRIGGER update_user_roles_updated_at
    BEFORE UPDATE ON user_roles
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_income_categories_updated_at ON income_categories;
CREATE TRIGGER update_income_categories_updated_at
    BEFORE UPDATE ON income_categories
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_expense_categories_updated_at ON expense_categories;
CREATE TRIGGER update_expense_categories_updated_at
    BEFORE UPDATE ON expense_categories
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

