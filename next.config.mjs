// Server configuration logging
function logServerConfig() {
  // Check for database configuration
  const databaseUrl = 
    process.env.DATABASE_URL || 
    process.env.POSTGRES_URL || 
    process.env.POSTGRES_PRISMA_URL || 
    process.env.POSTGRES_URL_NON_POOLING ||
    null

  // Extract database info from URL
  let dbInfo = "Not configured"
  if (databaseUrl) {
    try {
      const url = new URL(databaseUrl)
      const hostname = url.hostname || "unknown"
      const database = url.pathname?.replace("/", "") || "unknown"
      // Mask sensitive parts but show useful info
      if (hostname.includes("neon")) {
        dbInfo = `Neon PostgreSQL (${hostname.split(".")[0]})`
      } else {
        dbInfo = `PostgreSQL (${hostname}/${database})`
      }
    } catch {
      dbInfo = "Configured (Neon PostgreSQL)"
    }
  }

  // Storage configuration
  const hasBlobStorage = process.env.BLOB_READ_WRITE_TOKEN || process.env.VERCEL_BLOB_STORE_ID
  const hasStorageUrl = process.env.STORAGE_URL || process.env.BLOB_STORAGE_URL
  const storageType = process.env.STORAGE_TYPE
  
  let storageInfo = "Database only (no file storage)"
  if (hasBlobStorage) {
    storageInfo = "Vercel Blob Storage"
  } else if (hasStorageUrl) {
    storageInfo = storageType || "External storage configured"
  } else if (storageType) {
    storageInfo = storageType
  }

  console.log("   - Database:        ", dbInfo)
  console.log("   - Storage:         ", storageInfo)
}

// Log configuration when config is loaded
logServerConfig()

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
  },
}

export default nextConfig