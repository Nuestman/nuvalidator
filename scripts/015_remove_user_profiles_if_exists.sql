-- Remove user_profiles table if it exists and conflicts with members table
-- This consolidates all user profile data into the members table

-- Check if user_profiles table exists and drop it
DO $$
BEGIN
  IF EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'user_profiles'
  ) THEN
    -- Migrate any data from user_profiles to members if needed
    -- (This is a placeholder - adjust based on your actual user_profiles schema)
    
    -- Drop the conflicting table
    DROP TABLE IF EXISTS user_profiles CASCADE;
    
    RAISE NOTICE 'user_profiles table has been removed. All profile data should be in members table.';
  ELSE
    RAISE NOTICE 'user_profiles table does not exist. No action needed.';
  END IF;
END $$;

