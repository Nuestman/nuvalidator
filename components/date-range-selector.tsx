"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Calendar } from "lucide-react"
import { cn } from "@/lib/utils"

type DateRange = "this_month" | "last_month" | "ytd"

const dateRangeOptions: { value: DateRange; label: string }[] = [
  { value: "this_month", label: "This Month" },
  { value: "last_month", label: "Last Month" },
  { value: "ytd", label: "Year to Date" },
]

export function DateRangeSelector({ currentRange }: { currentRange: DateRange }) {
  const router = useRouter()
  const searchParams = useSearchParams()

  const handleRangeChange = (range: DateRange) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set("range", range)
    router.push(`?${params.toString()}`)
  }

  return (
    <div className="flex items-center gap-2 p-1 rounded-lg border bg-card">
      <Calendar className="h-4 w-4 text-muted-foreground ml-2" />
      {dateRangeOptions.map((option) => (
        <Button
          key={option.value}
          variant={currentRange === option.value ? "default" : "ghost"}
          size="sm"
          onClick={() => handleRangeChange(option.value)}
          className={cn(
            "h-8 px-3 text-xs",
            currentRange === option.value && "bg-primary text-primary-foreground"
          )}
        >
          {option.label}
        </Button>
      ))}
    </div>
  )
}

