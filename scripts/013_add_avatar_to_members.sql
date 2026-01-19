-- Add avatar/profile_picture field to members table
-- This allows members to have profile pictures stored in blob storage

ALTER TABLE members
ADD COLUMN IF NOT EXISTS avatar_url TEXT;

-- Add index for faster lookups
CREATE INDEX IF NOT EXISTS idx_members_avatar_url ON members(avatar_url) WHERE avatar_url IS NOT NULL;

-- Add comment for documentation
COMMENT ON COLUMN members.avatar_url IS 'URL to the member profile picture stored in blob storage';

