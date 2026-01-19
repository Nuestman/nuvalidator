"use client"

import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts"
import { formatCurrency } from "@/lib/currency-client"

interface ExpenseData {
  name: string
  total: string | number
}

const COLORS = ["#ef4444", "#f59e0b", "#eab308", "#84cc16", "#22c55e", "#14b8a6"]

export function ExpenseByCategory({ data, currencyCode = "USD" }: { data: ExpenseData[], currencyCode?: string }) {
  const chartData = data.map((item) => ({
    name: item.name,
    value: Number(item.total),
  }))

  if (chartData.length === 0 || chartData.every((item) => item.value === 0)) {
    return (
      <div className="h-[300px] flex items-center justify-center text-muted-foreground">
        No expense data available for this period
      </div>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie data={chartData} cx="50%" cy="50%" labelLine={false} outerRadius={80} fill="#8884d8" dataKey="value">
          {chartData.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip formatter={(value: number) => formatCurrency(value, currencyCode)} />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  )
}
