-- Add last_login field to users table for tracking user activity
ALTER TABLE users
ADD COLUMN IF NOT EXISTS last_login TIMESTAMP;

-- Add index for faster queries
CREATE INDEX IF NOT EXISTS idx_users_last_login ON users(last_login) WHERE last_login IS NOT NULL;

-- Add comment for documentation
COMMENT ON COLUMN users.last_login IS 'Timestamp of the user last login';

