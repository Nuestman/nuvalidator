-- Add 2FA requirement toggle to tenants table
-- Allows tenants to require 2FA for all their users

ALTER TABLE tenants
ADD COLUMN IF NOT EXISTS require_2fa BOOLEAN DEFAULT false;

-- Add comment for documentation
COMMENT ON COLUMN tenants.require_2fa IS 'Whether this tenant requires 2FA for all users';

