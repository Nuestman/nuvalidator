/**
 * Seed Script: Create 10 Church Members
 * 
 * This script creates 10 church members with associated user accounts.
 * Each member requires a user account first, then a member record.
 * 
 * Usage:
 *   npx tsx scripts/010_seed_church_members.ts
 */

import { neon } from "@neondatabase/serverless"
import bcrypt from "bcryptjs"
import { resolve } from "path"
import { config } from "dotenv"

// Load .env.local file explicitly
config({ path: resolve(process.cwd(), ".env.local") })

// Get database URL from environment
const databaseUrl =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.POSTGRES_URL_NON_POOLING ||
  ""

if (!databaseUrl) {
  console.error("❌ Error: DATABASE_URL environment variable is required")
  console.error("   Set DATABASE_URL in your .env.local file")
  process.exit(1)
}

const sql = neon(databaseUrl)

// 10 Church members data with Ghanaian names
const churchMembers = [
  {
    full_name: "Kwame Asante",
    email: "kwame.asante@church.org",
    phone: "+233-241-234-567",
    address: "123 Liberation Road, Accra",
    date_of_birth: "1985-03-15",
    joined_date: "2020-01-15",
    membership_status: "active",
  },
  {
    full_name: "Ama Osei",
    email: "ama.osei@church.org",
    phone: "+233-242-345-678",
    address: "456 Independence Avenue, Accra",
    date_of_birth: "1990-07-22",
    joined_date: "2019-05-20",
    membership_status: "active",
  },
  {
    full_name: "Kojo Mensah",
    email: "kojo.mensah@church.org",
    phone: "+233-243-456-789",
    address: "789 High Street, Kumasi",
    date_of_birth: "1978-11-08",
    joined_date: "2018-03-10",
    membership_status: "active",
  },
  {
    full_name: "Akosua Darko",
    email: "akosua.darko@church.org",
    phone: "+233-244-567-890",
    address: "321 Castle Road, Cape Coast",
    date_of_birth: "1982-09-30",
    joined_date: "2021-02-14",
    membership_status: "active",
  },
  {
    full_name: "Yaw Appiah",
    email: "yaw.appiah@church.org",
    phone: "+233-245-678-901",
    address: "654 Ring Road, Kumasi",
    date_of_birth: "1995-05-12",
    joined_date: "2022-06-01",
    membership_status: "active",
  },
  {
    full_name: "Efua Adjei",
    email: "efua.adjei@church.org",
    phone: "+233-246-789-012",
    address: "987 Airport Road, Accra",
    date_of_birth: "1988-12-25",
    joined_date: "2020-08-20",
    membership_status: "active",
  },
  {
    full_name: "Kofi Baah",
    email: "kofi.baah@church.org",
    phone: "+233-247-890-123",
    address: "147 Adabraka Road, Accra",
    date_of_birth: "1983-04-18",
    joined_date: "2019-11-05",
    membership_status: "active",
  },
  {
    full_name: "Abena Gyamfi",
    email: "abena.gyamfi@church.org",
    phone: "+233-248-901-234",
    address: "258 Spintex Road, Accra",
    date_of_birth: "1992-08-10",
    joined_date: "2021-09-12",
    membership_status: "active",
  },
  {
    full_name: "Nana Boateng",
    email: "nana.boateng@church.org",
    phone: "+233-249-012-345",
    address: "369 Osu Oxford Street, Accra",
    date_of_birth: "1975-06-22",
    joined_date: "2017-04-03",
    membership_status: "active",
  },
  {
    full_name: "Akua Frimpong",
    email: "akua.frimpong@church.org",
    phone: "+233-250-123-456",
    address: "741 Tema Motorway, Tema",
    date_of_birth: "1991-10-05",
    joined_date: "2022-01-18",
    membership_status: "active",
  },
]

async function seedChurchMembers() {
  console.log("🌱 Starting church members seed...")
  console.log(`   Creating ${churchMembers.length} church members...`)
  console.log("")

  try {
    // Default password for all seeded members (should be changed after first login)
    const defaultPassword = "Member@123"
    const passwordHash = await bcrypt.hash(defaultPassword, 10)

    let createdCount = 0
    let skippedCount = 0

    for (const member of churchMembers) {
      try {
        // Check if user already exists
        const existingUser = (await sql`
          SELECT id FROM users WHERE email = ${member.email}
        `) as Array<{ id: number }>

        let userId: number

        if (existingUser.length > 0) {
          // User exists, check if member record exists
          userId = existingUser[0].id
          const existingMember = (await sql`
            SELECT id FROM members WHERE user_id = ${userId}
          `) as Array<{ id: number }>

          if (existingMember.length > 0) {
            console.log(`   ⏭️  Skipped: ${member.full_name} (already a member)`)
            skippedCount++
            continue
          }

          // User exists but no member record - create member record
          await sql`
            INSERT INTO members (user_id, phone, address, date_of_birth, membership_status, joined_date)
            VALUES (
              ${userId},
              ${member.phone},
              ${member.address},
              ${member.date_of_birth},
              ${member.membership_status},
              ${member.joined_date}
            )
          `
          console.log(`   ✅ Created member record for: ${member.full_name}`)
          createdCount++
        } else {
          // Create user first
          const newUser = (await sql`
            INSERT INTO users (email, password_hash, full_name, role, is_active)
            VALUES (${member.email}, ${passwordHash}, ${member.full_name}, 'member', true)
            RETURNING id
          `) as Array<{ id: number }>

          userId = newUser[0].id

          // Create member record
          await sql`
            INSERT INTO members (user_id, phone, address, date_of_birth, membership_status, joined_date)
            VALUES (
              ${userId},
              ${member.phone},
              ${member.address},
              ${member.date_of_birth},
              ${member.membership_status},
              ${member.joined_date}
            )
          `
          console.log(`   ✅ Created: ${member.full_name} (${member.email})`)
          createdCount++
        }
      } catch (error: any) {
        console.error(`   ❌ Error creating ${member.full_name}:`, error.message)
        // Continue with next member
      }
    }

    console.log("")
    console.log(`✅ Church members seed completed!`)
    console.log(`   Created: ${createdCount}`)
    console.log(`   Skipped: ${skippedCount}`)
    console.log("")
    console.log("📝 Default password for all members: Member@123")
    console.log("   Members should change their password on first login.")
  } catch (error) {
    console.error("❌ Error seeding church members:", error)
    throw error
  }
}

seedChurchMembers()
  .then(() => {
    console.log("🎉 Seed completed successfully!")
    process.exit(0)
  })
  .catch((error) => {
    console.error("❌ Seed failed:", error)
    process.exit(1)
  })

