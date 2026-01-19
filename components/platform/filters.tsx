"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent } from "@/components/ui/card"
import { Search, X, Filter } from "lucide-react"
import { useRouter, useSearchParams } from "next/navigation"

interface FilterOption {
  value: string
  label: string
}

interface FilterField {
  key: string
  label: string
  type: "text" | "select" | "date"
  placeholder?: string
  options?: FilterOption[]
}

interface FiltersProps {
  fields: FilterField[]
  onApply?: (filters: Record<string, string>) => void
}

export function Filters({ fields, onApply }: FiltersProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isOpen, setIsOpen] = useState(false)
  const [filters, setFilters] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {}
    fields.forEach(field => {
      const value = searchParams.get(field.key)
      if (value) initial[field.key] = value
    })
    return initial
  })

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }))
  }

  const handleApply = () => {
    const params = new URLSearchParams(searchParams.toString())
    
    // Clear existing filter params
    fields.forEach(field => {
      params.delete(field.key)
    })

    // Add new filter params
    Object.entries(filters).forEach(([key, value]) => {
      if (value && value.trim() !== "") {
        params.set(key, value.trim())
      }
    })

    // Reset to first page when filters change
    params.delete("page")
    
    router.push(`?${params.toString()}`)
    
    if (onApply) {
      onApply(filters)
    }
    
    setIsOpen(false)
  }

  const handleClear = () => {
    const cleared: Record<string, string> = {}
    fields.forEach(field => {
      cleared[field.key] = ""
    })
    setFilters(cleared)
    
    const params = new URLSearchParams(searchParams.toString())
    fields.forEach(field => {
      params.delete(field.key)
    })
    params.delete("page")
    
    router.push(`?${params.toString()}`)
    
    if (onApply) {
      onApply(cleared)
    }
  }

  const hasActiveFilters = Object.values(filters).some(v => v && v.trim() !== "")

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          onClick={() => setIsOpen(!isOpen)}
          className="cursor-pointer"
        >
          <Filter className="h-4 w-4 mr-2" />
          Filters
          {hasActiveFilters && (
            <span className="ml-2 h-5 w-5 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center">
              {Object.values(filters).filter(v => v && v.trim() !== "").length}
            </span>
          )}
        </Button>
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleClear}
            className="cursor-pointer"
          >
            <X className="h-4 w-4 mr-1" />
            Clear
          </Button>
        )}
      </div>

      {isOpen && (
        <Card>
          <CardContent className="pt-6">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {fields.map((field) => (
                <div key={field.key} className="space-y-2">
                  <Label htmlFor={field.key}>{field.label}</Label>
                  {field.type === "text" && (
                    <Input
                      id={field.key}
                      value={filters[field.key] || ""}
                      onChange={(e) => handleFilterChange(field.key, e.target.value)}
                      placeholder={field.placeholder || `Filter by ${field.label.toLowerCase()}`}
                      className="cursor-pointer"
                    />
                  )}
                  {field.type === "select" && (
                    <Select
                      value={filters[field.key] || ""}
                      onValueChange={(value) => handleFilterChange(field.key, value)}
                    >
                      <SelectTrigger id={field.key} className="cursor-pointer">
                        <SelectValue placeholder={field.placeholder || `Select ${field.label.toLowerCase()}`} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">All</SelectItem>
                        {field.options?.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                  {field.type === "date" && (
                    <Input
                      id={field.key}
                      type="date"
                      value={filters[field.key] || ""}
                      onChange={(e) => handleFilterChange(field.key, e.target.value)}
                      className="cursor-pointer"
                    />
                  )}
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 mt-4 pt-4 border-t">
              <Button variant="outline" onClick={() => setIsOpen(false)} className="cursor-pointer">
                Cancel
              </Button>
              <Button onClick={handleApply} className="cursor-pointer">
                <Search className="h-4 w-4 mr-2" />
                Apply Filters
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}


