-- Delete existing admin user if exists
DELETE FROM users WHERE email = 'admin@church.org';

-- This script will be followed by a Node.js script to insert the admin user
-- with a properly hashed password
