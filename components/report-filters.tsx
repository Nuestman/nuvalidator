"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Calendar, Filter, X } from "lucide-react"
import { format, startOfMonth, endOfMonth, startOfYear, endOfYear, subMonths, subDays, addDays } from "date-fns"

export type DateRangePreset = "today" | "this_week" | "this_month" | "last_month" | "this_year" | "last_year" | "custom"

export interface ReportFiltersProps {
  dateRange: DateRangePreset
  onDateRangeChange: (range: DateRangePreset) => void
  startDate?: Date
  endDate?: Date
  onStartDateChange?: (date: Date) => void
  onEndDateChange?: (date: Date) => void
  categoryFilter?: string
  onCategoryFilterChange?: (category: string) => void
  categories?: { id: string; name: string }[]
  showCategoryFilter?: boolean
  title?: string
}

export function ReportFilters({
  dateRange,
  onDateRangeChange,
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  categoryFilter,
  onCategoryFilterChange,
  categories = [],
  showCategoryFilter = false,
  title = "Filters",
}: ReportFiltersProps) {
  const [showCustomDates, setShowCustomDates] = useState(dateRange === "custom")

  const handleDateRangeChange = (value: string) => {
    const newRange = value as DateRangePreset
    onDateRangeChange(newRange)

    if (newRange === "custom") {
      setShowCustomDates(true)
    } else {
      setShowCustomDates(false)
      // Set dates based on preset
      const now = new Date()
      let start: Date
      let end: Date = now

      switch (newRange) {
        case "today":
          start = now
          end = now
          break
        case "this_week":
          start = subDays(now, 7)
          break
        case "this_month":
          start = startOfMonth(now)
          end = endOfMonth(now)
          break
        case "last_month":
          start = startOfMonth(subMonths(now, 1))
          end = endOfMonth(subMonths(now, 1))
          break
        case "this_year":
          start = startOfYear(now)
          end = endOfYear(now)
          break
        case "last_year":
          start = startOfYear(subMonths(now, 12))
          end = endOfYear(subMonths(now, 12))
          break
        default:
          return
      }

      if (onStartDateChange) onStartDateChange(start)
      if (onEndDateChange) onEndDateChange(end)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Filter className="h-5 w-5" />
          {title}
        </CardTitle>
        <CardDescription>Filter report data by date range and category</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Date Range
            </label>
            <Select value={dateRange} onValueChange={handleDateRangeChange}>
              <SelectTrigger>
                <SelectValue placeholder="Select date range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="this_week">This Week</SelectItem>
                <SelectItem value="this_month">This Month</SelectItem>
                <SelectItem value="last_month">Last Month</SelectItem>
                <SelectItem value="this_year">This Year</SelectItem>
                <SelectItem value="last_year">Last Year</SelectItem>
                <SelectItem value="custom">Custom Range</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {showCategoryFilter && categories.length > 0 && (
            <div className="space-y-2">
              <label className="text-sm font-medium">Category</label>
              <Select value={categoryFilter || "all"} onValueChange={onCategoryFilterChange}>
                <SelectTrigger>
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        {showCustomDates && (
          <div className="grid gap-4 md:grid-cols-2 pt-2 border-t">
            <div className="space-y-2">
              <label className="text-sm font-medium">Start Date</label>
              <input
                type="date"
                value={startDate ? format(startDate, "yyyy-MM-dd") : ""}
                onChange={(e) => onStartDateChange && onStartDateChange(new Date(e.target.value))}
                className="w-full px-3 py-2 border rounded-md"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">End Date</label>
              <input
                type="date"
                value={endDate ? format(endDate, "yyyy-MM-dd") : ""}
                onChange={(e) => onEndDateChange && onEndDateChange(new Date(e.target.value))}
                className="w-full px-3 py-2 border rounded-md"
              />
            </div>
          </div>
        )}

        {startDate && endDate && (
          <div className="text-xs text-muted-foreground pt-2 border-t">
            <span>
              Selected: {format(startDate, "MMM d, yyyy")} - {format(endDate, "MMM d, yyyy")}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

