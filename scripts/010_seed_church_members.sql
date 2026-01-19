/**
 * Seed Script: Create 10 Church Members (SQL Version)
 * 
 * This SQL script creates 10 church members with associated user accounts.
 * Each member requires a user account first, then a member record.
 * 
 * IMPORTANT NOTES:
 * 1. The password_hash uses a bcrypt hash for "Member@123"
 *    Users should change their password on first login
 * 2. If users already exist, only member records will be created
 * 3. If both user and member exist, they will be skipped (ON CONFLICT)
 * 
 * Usage:
 *   Run this SQL script directly in your database client or via psql
 *   Or use: npx tsx scripts/run-migration.ts scripts/010_seed_church_members.sql
 */

-- Password hash for "Member@123" (bcrypt)
-- Users should change this on first login
-- Default password: Member@123
-- To generate a new hash, use: npx tsx -e "import bcrypt from 'bcryptjs'; bcrypt.hash('Member@123', 10).then(console.log)"

-- ============================================================================
-- STEP 1: Create User Accounts
-- ============================================================================

INSERT INTO users (email, password_hash, full_name, role, is_active) VALUES
  ('kwame.asante@church.org', '$2b$10$IyKu9A4tzgY/2rS7NR9iSuKe303INNYvBA.sG30kXZIMyH7EzV2pu', 'Kwame Asante', 'member', true),
  ('ama.osei@church.org', '$2b$10$IyKu9A4tzgY/2rS7NR9iSuKe303INNYvBA.sG30kXZIMyH7EzV2pu', 'Ama Osei', 'member', true),
  ('kojo.mensah@church.org', '$2b$10$IyKu9A4tzgY/2rS7NR9iSuKe303INNYvBA.sG30kXZIMyH7EzV2pu', 'Kojo Mensah', 'member', true),
  ('akosua.darko@church.org', '$2b$10$IyKu9A4tzgY/2rS7NR9iSuKe303INNYvBA.sG30kXZIMyH7EzV2pu', 'Akosua Darko', 'member', true),
  ('yaw.appiah@church.org', '$2b$10$IyKu9A4tzgY/2rS7NR9iSuKe303INNYvBA.sG30kXZIMyH7EzV2pu', 'Yaw Appiah', 'member', true),
  ('efua.adjei@church.org', '$2b$10$IyKu9A4tzgY/2rS7NR9iSuKe303INNYvBA.sG30kXZIMyH7EzV2pu', 'Efua Adjei', 'member', true),
  ('kofi.baah@church.org', '$2b$10$IyKu9A4tzgY/2rS7NR9iSuKe303INNYvBA.sG30kXZIMyH7EzV2pu', 'Kofi Baah', 'member', true),
  ('abena.gyamfi@church.org', '$2b$10$IyKu9A4tzgY/2rS7NR9iSuKe303INNYvBA.sG30kXZIMyH7EzV2pu', 'Abena Gyamfi', 'member', true),
  ('nana.boateng@church.org', '$2b$10$IyKu9A4tzgY/2rS7NR9iSuKe303INNYvBA.sG30kXZIMyH7EzV2pu', 'Nana Boateng', 'member', true),
  ('akua.frimpong@church.org', '$2b$10$IyKu9A4tzgY/2rS7NR9iSuKe303INNYvBA.sG30kXZIMyH7EzV2pu', 'Akua Frimpong', 'member', true)
ON CONFLICT (email) DO NOTHING;

-- ============================================================================
-- STEP 2: Create Member Records
-- ============================================================================

-- Get user IDs and insert member records
-- Note: This assumes the users were created above. If users already exist,
-- this will use their existing IDs.

INSERT INTO members (user_id, phone, address, date_of_birth, membership_status, joined_date)
SELECT 
  u.id,
  m.phone,
  m.address,
  m.date_of_birth::DATE,
  m.membership_status,
  m.joined_date::DATE
FROM (VALUES
  ('kwame.asante@church.org', '+233-241-234-567', '123 Liberation Road, Accra', '1985-03-15', 'active', '2020-01-15'),
  ('ama.osei@church.org', '+233-242-345-678', '456 Independence Avenue, Accra', '1990-07-22', 'active', '2019-05-20'),
  ('kojo.mensah@church.org', '+233-243-456-789', '789 High Street, Kumasi', '1978-11-08', 'active', '2018-03-10'),
  ('akosua.darko@church.org', '+233-244-567-890', '321 Castle Road, Cape Coast', '1982-09-30', 'active', '2021-02-14'),
  ('yaw.appiah@church.org', '+233-245-678-901', '654 Ring Road, Kumasi', '1995-05-12', 'active', '2022-06-01'),
  ('efua.adjei@church.org', '+233-246-789-012', '987 Airport Road, Accra', '1988-12-25', 'active', '2020-08-20'),
  ('kofi.baah@church.org', '+233-247-890-123', '147 Adabraka Road, Accra', '1983-04-18', 'active', '2019-11-05'),
  ('abena.gyamfi@church.org', '+233-248-901-234', '258 Spintex Road, Accra', '1992-08-10', 'active', '2021-09-12'),
  ('nana.boateng@church.org', '+233-249-012-345', '369 Osu Oxford Street, Accra', '1975-06-22', 'active', '2017-04-03'),
  ('akua.frimpong@church.org', '+233-250-123-456', '741 Tema Motorway, Tema', '1991-10-05', 'active', '2022-01-18')
) AS m(email, phone, address, date_of_birth, membership_status, joined_date)
INNER JOIN users u ON u.email = m.email
WHERE NOT EXISTS (
  SELECT 1 FROM members mem WHERE mem.user_id = u.id
);

-- ============================================================================
-- Verification Query
-- ============================================================================

-- Run this to verify the seed was successful:
-- SELECT 
--   u.id,
--   u.full_name,
--   u.email,
--   m.id as member_id,
--   m.phone,
--   m.membership_status,
--   m.joined_date
-- FROM users u
-- LEFT JOIN members m ON m.user_id = u.id
-- WHERE u.email LIKE '%@church.org'
-- ORDER BY u.full_name;

