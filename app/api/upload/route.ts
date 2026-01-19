import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { uploadFile, getTenantName } from "@/lib/blob-storage"

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const formData = await request.formData()
    const file = formData.get("file") as File
    const category = formData.get("category") as "avatars" | "logos" | "documents" | "receipts" | "invoices"

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 })
    }

    // Validate file type
    const allowedTypes = {
      avatars: ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"],
      logos: ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/svg+xml"],
      documents: ["application/pdf", "image/jpeg", "image/jpg", "image/png"],
      receipts: ["image/jpeg", "image/jpg", "image/png", "application/pdf"],
      invoices: ["application/pdf", "image/jpeg", "image/jpg", "image/png"],
    }

    if (!category || !allowedTypes[category]) {
      return NextResponse.json({ error: "Invalid category" }, { status: 400 })
    }

    if (!allowedTypes[category].includes(file.type)) {
      return NextResponse.json(
        { error: `File type not allowed. Allowed types: ${allowedTypes[category].join(", ")}` },
        { status: 400 }
      )
    }

    // Validate file size (max 5MB for images, 10MB for documents)
    const maxSize = category === "documents" || category === "invoices" ? 10 * 1024 * 1024 : 5 * 1024 * 1024
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: `File size exceeds maximum allowed size (${maxSize / 1024 / 1024}MB)` },
        { status: 400 }
      )
    }

    // Check if BLOB_READ_WRITE_TOKEN is configured
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      console.error("[Upload API] BLOB_READ_WRITE_TOKEN not configured")
      return NextResponse.json(
        { error: "File upload is not configured. Please set BLOB_READ_WRITE_TOKEN in environment variables." },
        { status: 500 }
      )
    }

    const tenantName = await getTenantName()
    const filename = file.name || `upload-${Date.now()}`

    const result = await uploadFile(file, tenantName, category, filename)

    return NextResponse.json({
      success: true,
      url: result.url,
      pathname: result.pathname,
    })
  } catch (error) {
    console.error("[Upload API] Error:", error)
    const errorMessage = error instanceof Error ? error.message : "Failed to upload file"
    
    // Provide more helpful error messages
    if (errorMessage.includes("BLOB_READ_WRITE_TOKEN") || errorMessage.includes("token")) {
      return NextResponse.json(
        { error: "File upload configuration error. Please check BLOB_READ_WRITE_TOKEN in environment variables." },
        { status: 500 }
      )
    }
    
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    )
  }
}

