import { startRestore } from "@/app/actions/database"
import { NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { backupId, confirmation } = body

    if (!backupId) {
      return NextResponse.json(
        { error: "Backup ID is required" },
        { status: 400 }
      )
    }

    if (!confirmation) {
      return NextResponse.json(
        { error: "Confirmation is required" },
        { status: 400 }
      )
    }

    const result = await startRestore(backupId, confirmation)
    return NextResponse.json(result)
  } catch (error: any) {
    console.error("[API] Error starting restore:", error)
    return NextResponse.json(
      { error: error.message || "Failed to start restore" },
      { status: 500 }
    )
  }
}

