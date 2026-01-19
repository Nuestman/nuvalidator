"use client"

import { useRouter, usePathname } from "next/navigation"
import { Button } from "@/components/ui/button"
import { LayoutGrid, List } from "lucide-react"

export function ViewToggle({ currentView }: { currentView: string }) {
  const router = useRouter()
  const pathname = usePathname()

  const toggleView = (view: string) => {
    router.push(`${pathname}?view=${view}`)
  }

  return (
    <div className="flex gap-1 border rounded-md p-1">
      <Button
        variant={currentView === "card" ? "secondary" : "ghost"}
        size="sm"
        onClick={() => toggleView("card")}
        className="h-8 px-2 cursor-pointer"
      >
        <LayoutGrid className="h-4 w-4" />
      </Button>
      <Button
        variant={currentView === "table" ? "secondary" : "ghost"}
        size="sm"
        onClick={() => toggleView("table")}
        className="h-8 px-2 cursor-pointer"
      >
        <List className="h-4 w-4" />
      </Button>
    </div>
  )
}
