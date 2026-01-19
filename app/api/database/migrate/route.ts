import { runMigration } from "@/app/actions/database"
import { NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { migrationName } = body

    if (!migrationName) {
      return NextResponse.json(
        { error: "Migration name is required" },
        { status: 400 }
      )
    }

    const result = await runMigration(migrationName)
    return NextResponse.json(result)
  } catch (error: any) {
    console.error("[API] Error running migration:", error)
    return NextResponse.json(
      { error: error.message || "Failed to run migration" },
      { status: 500 }
    )
  }
}

