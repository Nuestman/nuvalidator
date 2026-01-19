import { listMigrations } from "@/app/actions/database"
import { NextResponse } from "next/server"

export async function GET() {
  try {
    const migrations = await listMigrations()
    return NextResponse.json({ migrations })
  } catch (error: any) {
    console.error("[API] Error listing migrations:", error)
    return NextResponse.json(
      { error: error.message || "Failed to list migrations" },
      { status: 500 }
    )
  }
}

