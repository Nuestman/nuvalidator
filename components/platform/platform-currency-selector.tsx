"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { updatePlatformCurrency } from "@/app/actions/platform-settings"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"

interface PlatformCurrencySelectorProps {
  currentCurrency?: string
}

const CURRENCIES = [
  { code: "USD", symbol: "$", name: "US Dollar" },
  { code: "EUR", symbol: "€", name: "Euro" },
  { code: "GBP", symbol: "£", name: "British Pound" },
  { code: "NGN", symbol: "₦", name: "Nigerian Naira" },
  { code: "KES", symbol: "KSh", name: "Kenyan Shilling" },
  { code: "ZAR", symbol: "R", name: "South African Rand" },
  { code: "GHS", symbol: "₵", name: "Ghanaian Cedi" },
  { code: "UGX", symbol: "USh", name: "Ugandan Shilling" },
  { code: "TZS", symbol: "TSh", name: "Tanzanian Shilling" },
  { code: "ETB", symbol: "Br", name: "Ethiopian Birr" },
  { code: "CAD", symbol: "C$", name: "Canadian Dollar" },
  { code: "AUD", symbol: "A$", name: "Australian Dollar" },
  { code: "INR", symbol: "₹", name: "Indian Rupee" },
  { code: "CNY", symbol: "¥", name: "Chinese Yuan" },
  { code: "JPY", symbol: "¥", name: "Japanese Yen" },
]

export function PlatformCurrencySelector({ currentCurrency = "USD" }: PlatformCurrencySelectorProps) {
  const [currency, setCurrency] = useState(currentCurrency)
  const [updating, setUpdating] = useState(false)
  const [error, setError] = useState("")
  const router = useRouter()

  useEffect(() => {
    setCurrency(currentCurrency)
  }, [currentCurrency])

  const handleCurrencyChange = async (newCurrency: string) => {
    setCurrency(newCurrency)
    setUpdating(true)
    setError("")

    try {
      const result = await updatePlatformCurrency(newCurrency)
      
      if (result.error) {
        setError(result.error)
        setCurrency(currentCurrency)
        toast.error(result.error)
      } else {
        toast.success("Platform currency updated successfully")
        router.refresh()
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to update currency"
      setError(errorMessage)
      setCurrency(currentCurrency)
      toast.error(errorMessage)
    } finally {
      setUpdating(false)
    }
  }

  const selectedCurrency = CURRENCIES.find(c => c.code === currency)

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="currency">Platform Default Currency</Label>
        <p className="text-sm text-muted-foreground">
          Select the default currency for the platform (affects frontend and dashboard defaults)
        </p>
      </div>

      {error && (
        <div className="p-3 text-sm text-destructive bg-destructive/10 border border-destructive rounded-lg">
          {error}
        </div>
      )}

      <Select value={currency} onValueChange={handleCurrencyChange} disabled={updating}>
        <SelectTrigger id="currency" className="w-full sm:w-[300px] cursor-pointer">
          <SelectValue>
            {selectedCurrency ? `${selectedCurrency.symbol} ${selectedCurrency.name} (${selectedCurrency.code})` : currency}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {CURRENCIES.map((curr) => (
            <SelectItem key={curr.code} value={curr.code}>
              {curr.symbol} {curr.name} ({curr.code})
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {updating && (
        <p className="text-sm text-muted-foreground">Updating currency...</p>
      )}
    </div>
  )
}


