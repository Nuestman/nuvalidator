-- Add email verification and password reset token fields to users table
-- This migration adds time-sensitive tokens for email verification and password reset

-- Add email verification fields
ALTER TABLE users
ADD COLUMN IF NOT EXISTS email_verified BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS email_verification_token VARCHAR(255),
ADD COLUMN IF NOT EXISTS email_verification_expires TIMESTAMP;

-- Add password reset token fields
ALTER TABLE users
ADD COLUMN IF NOT EXISTS password_reset_token VARCHAR(255),
ADD COLUMN IF NOT EXISTS password_reset_expires TIMESTAMP;

-- Update default value for is_active to false (users should be explicitly activated)
ALTER TABLE users
ALTER COLUMN is_active SET DEFAULT false;

-- Create index for faster token lookups
CREATE INDEX IF NOT EXISTS idx_users_email_verification_token ON users(email_verification_token) WHERE email_verification_token IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_users_password_reset_token ON users(password_reset_token) WHERE password_reset_token IS NOT NULL;

-- For existing users, mark them as verified (they've been using the system)
UPDATE users SET email_verified = true WHERE email_verified IS NULL;

