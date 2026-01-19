// Create platform admin user with properly hashed password
import dotenv from "dotenv"
import { join } from "path"

// Load .env.local file (Next.js uses .env.local by default)
dotenv.config({ path: join(process.cwd(), ".env.local") })
// Fallback to .env if .env.local doesn't exist
dotenv.config({ path: join(process.cwd(), ".env") })

import { sql } from "../lib/db"
import { hashPassword } from "../lib/auth"

async function createPlatformAdmin() {
  const email = "platformadmin@nuvalidator.com"
  const password = "PlatformAdmin@123" // Default password - should be changed after first login
  const fullName = "Platform Admin"

  console.log("[NuValidator] Creating platform admin user...")
  console.log(`[NuValidator] Email: ${email}`)
  console.log(`[NuValidator] Full Name: ${fullName}`)

  // Hash the password
  const passwordHash = await hashPassword(password)

  // Check if user already exists
  const existing = await sql`
    SELECT id, email, is_system_super_user FROM users WHERE email = ${email}
  ` as Array<{ id: number; email: string; is_system_super_user: boolean | null }>

  if (existing.length > 0) {
    const user = existing[0]
    console.log(`[NuValidator] User with email ${email} already exists (ID: ${user.id})`)
    
    // Update to ensure it's a platform admin
    const result = (await sql`
      UPDATE users
      SET 
        password_hash = ${passwordHash},
        full_name = ${fullName},
        is_active = true,
        email_verified = true,
        is_system_super_user = true,
        tenant_id = NULL,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ${user.id}
      RETURNING id, email, full_name, is_system_super_user
    `) as Array<{
      id: number
      email: string
      full_name: string
      is_system_super_user: boolean | null
    }>

    // Ensure the user has admin role via user_roles table
    // First, get the admin role_id
    const adminRole = await sql`
      SELECT id FROM roles WHERE name = 'admin' LIMIT 1
    ` as Array<{ id: number }>

    if (adminRole.length > 0 && user.id) {
      // Insert user role if it doesn't exist (for tenant_id, use NULL since system super user)
      // Note: Since user_roles requires tenant_id, we'll skip this for system super users
      // System super users don't need tenant-specific roles
    }

    console.log("[NuValidator] ✅ Platform admin user updated:", result[0])
    console.log("[NuValidator] Login credentials:")
    console.log(`[NuValidator] Email: ${email}`)
    console.log(`[NuValidator] Password: ${password}`)
    console.log("[NuValidator] ⚠️  Please change the password after first login!")
    return
  }

  // Insert the platform admin user
  const result = (await sql`
    INSERT INTO users (
      email, 
      password_hash, 
      full_name, 
      is_active, 
      email_verified, 
      is_system_super_user,
      tenant_id
    )
    VALUES (
      ${email}, 
      ${passwordHash}, 
      ${fullName}, 
      true, 
      true, 
      true,
      NULL
    )
    RETURNING id, email, full_name, is_system_super_user
  `) as Array<{
    id: number
    email: string
    full_name: string
    is_system_super_user: boolean | null
  }>

  if (result.length === 0) {
    throw new Error("Failed to create platform admin user")
  }

  console.log("[NuValidator] ✅ Platform admin user created:", result[0])
  console.log("[NuValidator] Login credentials:")
  console.log(`[NuValidator] Email: ${email}`)
  console.log(`[NuValidator] Password: ${password}`)
  console.log("[NuValidator] ⚠️  Please change the password after first login!")
}

createPlatformAdmin()
  .then(() => {
    console.log("[NuValidator] ✅ Platform admin setup complete!")
    process.exit(0)
  })
  .catch((error) => {
    console.error("[NuValidator] ❌ Error creating platform admin:", error)
    process.exit(1)
  })

