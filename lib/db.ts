import { neon } from "@neondatabase/serverless"

type NeonSQL = ReturnType<typeof neon>

let sqlInstance: NeonSQL | null = null

function getSQL(): NeonSQL {
  if (!sqlInstance) {
    const databaseUrl =
      process.env.DATABASE_URL ||
      process.env.POSTGRES_URL ||
      process.env.POSTGRES_PRISMA_URL ||
      process.env.POSTGRES_URL_NON_POOLING ||
      ""

    if (!databaseUrl) {
      throw new Error("Database connection string not found. Please ensure DATABASE_URL environment variable is set.")
    }

    sqlInstance = neon(databaseUrl)
  }

  return sqlInstance
}

// Type-safe SQL function that wraps the Neon client
export const sql = ((...args: Parameters<NeonSQL>) => {
  const client = getSQL()
  return client(...args)
}) as NeonSQL
