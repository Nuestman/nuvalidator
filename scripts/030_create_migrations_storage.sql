-- ============================================================================
-- Create Database Migrations Storage Table
-- ============================================================================
-- This migration creates a table to store migration files in the database
-- instead of relying on the filesystem, which is essential for serverless
-- environments like Vercel where the filesystem is read-only.
-- ============================================================================

CREATE TABLE IF NOT EXISTS database_migrations (
  id SERIAL PRIMARY KEY,
  filename VARCHAR(255) NOT NULL UNIQUE,
  original_filename VARCHAR(255),
  content TEXT NOT NULL,
  version INTEGER,
  description TEXT,
  file_size INTEGER,
  uploaded_by INTEGER REFERENCES users(id),
  uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Index for faster lookups
CREATE INDEX IF NOT EXISTS idx_database_migrations_filename ON database_migrations(filename);
CREATE INDEX IF NOT EXISTS idx_database_migrations_version ON database_migrations(version);

-- Add comment
COMMENT ON TABLE database_migrations IS 'Stores migration SQL files in the database for serverless compatibility';

