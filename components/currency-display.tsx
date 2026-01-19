import { getSystemSettings } from "@/app/actions/settings"
import { formatCurrency } from "@/lib/currency"

interface CurrencyDisplayProps {
  amount: number
  className?: string
}

export async function CurrencyDisplay({ amount, className }: CurrencyDisplayProps) {
  const settings = await getSystemSettings()
  const currencyCode = settings.currency || "USD"
  const formatted = formatCurrency(amount, currencyCode)

  return <span className={className}>{formatted}</span>
}

