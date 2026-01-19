// Create admin user with properly hashed password
import { sql } from "../lib/db"
import { hashPassword } from "../lib/auth"

async function createAdminUser() {
  const email = "admin@church.org"
  const password = "Admin@123"
  const fullName = "System Administrator"

  // Hash the password
  const passwordHash = await hashPassword(password)

  // Insert the admin user
  const result = (await sql`
    INSERT INTO users (email, password_hash, full_name, role, is_active)
    VALUES (${email}, ${passwordHash}, ${fullName}, 'admin', true)
    ON CONFLICT (email) DO UPDATE
    SET password_hash = ${passwordHash},
        full_name = ${fullName},
        role = 'admin',
        is_active = true,
        updated_at = NOW()
    RETURNING id, email, full_name, role
  `) as Array<{
    id: number
    email: string
    full_name: string
    role: string
  }>

  console.log("[ChurchMGT] Admin user created/updated:", result[0])
  console.log("[ChurchMGT] Login with:")
  console.log("[ChurchMGT] Email: admin@church.org")
  console.log("[ChurchMGT] Password: Admin@123")
}

createAdminUser()
  .then(() => {
    console.log("[ChurchMGT] Admin user setup complete!")
    process.exit(0)
  })
  .catch((error) => {
    console.error("[ChurchMGT] Error creating admin user:", error)
    process.exit(1)
  })
