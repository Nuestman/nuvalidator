import { listBackups } from "@/app/actions/database"
import { NextResponse } from "next/server"

export async function GET() {
  try {
    const backups = await listBackups()
    return NextResponse.json({ backups })
  } catch (error: any) {
    console.error("[API] Error listing backups:", error)
    return NextResponse.json(
      { error: error.message || "Failed to list backups" },
      { status: 500 }
    )
  }
}

