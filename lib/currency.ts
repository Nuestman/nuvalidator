// Currency utility functions

export interface CurrencyInfo {
  code: string
  symbol: string
  name: string
}

export const CURRENCIES: Record<string, CurrencyInfo> = {
  USD: { code: "USD", symbol: "$", name: "US Dollar" },
  EUR: { code: "EUR", symbol: "€", name: "Euro" },
  GBP: { code: "GBP", symbol: "£", name: "British Pound" },
  NGN: { code: "NGN", symbol: "₦", name: "Nigerian Naira" },
  KES: { code: "KES", symbol: "KSh", name: "Kenyan Shilling" },
  ZAR: { code: "ZAR", symbol: "R", name: "South African Rand" },
  GHS: { code: "GHS", symbol: "₵", name: "Ghanaian Cedi" },
  UGX: { code: "UGX", symbol: "USh", name: "Ugandan Shilling" },
  TZS: { code: "TZS", symbol: "TSh", name: "Tanzanian Shilling" },
  ETB: { code: "ETB", symbol: "Br", name: "Ethiopian Birr" },
  CAD: { code: "CAD", symbol: "C$", name: "Canadian Dollar" },
  AUD: { code: "AUD", symbol: "A$", name: "Australian Dollar" },
  INR: { code: "INR", symbol: "₹", name: "Indian Rupee" },
  CNY: { code: "CNY", symbol: "¥", name: "Chinese Yuan" },
  JPY: { code: "JPY", symbol: "¥", name: "Japanese Yen" },
}

export function formatCurrency(amount: number, currencyCode: string = "USD"): string {
  const currency = CURRENCIES[currencyCode] || CURRENCIES["USD"]
  
  // Format number with commas
  const formattedAmount = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
  
  // For currencies where symbol comes after (like most European currencies)
  if (currencyCode === "EUR" || currencyCode === "GBP") {
    return `${formattedAmount} ${currency.symbol}`
  }
  
  return `${currency.symbol}${formattedAmount}`
}

export function getCurrencySymbol(currencyCode: string = "USD"): string {
  const currency = CURRENCIES[currencyCode] || CURRENCIES["USD"]
  return currency.symbol
}

export function getCurrencyInfo(currencyCode: string = "USD"): CurrencyInfo {
  return CURRENCIES[currencyCode] || CURRENCIES["USD"]
}

