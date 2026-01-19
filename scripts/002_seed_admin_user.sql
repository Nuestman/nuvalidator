-- Insert a default admin user
-- Password: Admin@123 (hashed with bcrypt)
-- NOTE: In production, you should change this password immediately
INSERT INTO users (email, password_hash, full_name, role, is_active)
VALUES (
  'admin@church.org',
  '$2a$10$rZ8kVpZ.xY3qV5nQzN5wGeXH0qF3lLm.vRb0FzM8YwXjGzF3fHCmG',
  'System Administrator',
  'admin',
  true
);
