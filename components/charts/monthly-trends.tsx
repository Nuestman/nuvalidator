"use client"

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts"
import { formatCurrency } from "@/lib/currency-client"

interface TrendData {
  month: number
  income: string | number
  expenses: string | number
}

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

export function MonthlyTrends({ data, currencyCode = "USD" }: { data: TrendData[], currencyCode?: string }) {
  const chartData = data.map((item) => ({
    month: MONTH_NAMES[item.month - 1],
    income: Number(item.income),
    expenses: Number(item.expenses),
  }))

  return (
    <div className="w-full" style={{ minWidth: '600px', width: '100%' }}>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={chartData} width={600} height={300}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="month" />
          <YAxis />
          <Tooltip formatter={(value: number) => formatCurrency(value, currencyCode)} />
          <Legend />
          <Line type="monotone" dataKey="income" stroke="#10b981" strokeWidth={2} name="Income" />
          <Line type="monotone" dataKey="expenses" stroke="#ef4444" strokeWidth={2} name="Expenses" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
