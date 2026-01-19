-- Add 2FA (Two-Factor Authentication) fields to users table
-- Supports TOTP (Time-based One-Time Password) via apps like Google Authenticator

-- Add 2FA fields to users table
ALTER TABLE users
ADD COLUMN IF NOT EXISTS two_factor_secret TEXT,
ADD COLUMN IF NOT EXISTS two_factor_enabled BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS two_factor_verified BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS two_factor_backup_codes TEXT; -- JSON array of backup codes

-- Add index for faster lookups
CREATE INDEX IF NOT EXISTS idx_users_two_factor_enabled ON users(two_factor_enabled) WHERE two_factor_enabled = true;

-- Add comments for documentation
COMMENT ON COLUMN users.two_factor_secret IS 'Base32-encoded TOTP secret for 2FA';
COMMENT ON COLUMN users.two_factor_enabled IS 'Whether 2FA is enabled for this user';
COMMENT ON COLUMN users.two_factor_verified IS 'Whether 2FA setup has been verified (user confirmed it works)';
COMMENT ON COLUMN users.two_factor_backup_codes IS 'JSON array of backup codes for account recovery';

