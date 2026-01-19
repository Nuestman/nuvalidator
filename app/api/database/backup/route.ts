import { createBackup } from "@/app/actions/database"
import { NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { type } = body

    if (!type || (type !== "schema" && type !== "full")) {
      return NextResponse.json(
        { error: "Invalid backup type. Must be 'schema' or 'full'" },
        { status: 400 }
      )
    }

    const result = await createBackup(type)
    
    // Return file as download (backups are generated on-demand and downloaded immediately)
    return new NextResponse(result.content, {
      headers: {
        "Content-Type": "application/sql",
        "Content-Disposition": `attachment; filename="${result.filename}"`,
      },
    })
  } catch (error: any) {
    console.error("[API] Error creating backup:", error)
    return NextResponse.json(
      { error: error.message || "Failed to create backup" },
      { status: 500 }
    )
  }
}

