-- Add avatar_url column to users table for platform administrators
-- Platform admins don't have member records, so they need avatar_url in users table

ALTER TABLE users
ADD COLUMN IF NOT EXISTS avatar_url TEXT;

-- Add index for faster lookups
CREATE INDEX IF NOT EXISTS idx_users_avatar_url ON users(avatar_url) WHERE avatar_url IS NOT NULL;

-- Add comment for documentation
COMMENT ON COLUMN users.avatar_url IS 'URL to the user profile picture stored in blob storage. Used primarily for platform administrators who do not have member records.';

