"use client"

import { Button } from "@/components/ui/button"
import { Download, FileText, FileSpreadsheet, Image as ImageIcon, FileDown } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ExportData, exportToPDF, exportToCSV, exportToExcel, exportChartAsImage } from "@/lib/export-utils"
import { useRef } from "react"

interface ReportExportButtonsProps {
  data: ExportData
  filename: string
  chartElementId?: string
  includeCharts?: boolean
  onExportStart?: () => void
  onExportComplete?: () => void
}

export function ReportExportButtons({
  data,
  filename,
  chartElementId,
  includeCharts = false,
  onExportStart,
  onExportComplete,
}: ReportExportButtonsProps) {

  const handlePDFExport = async () => {
    try {
      onExportStart?.()
      const chartElements = chartElementId
        ? [document.getElementById(chartElementId) as HTMLElement].filter(Boolean)
        : undefined
      await exportToPDF(data, `${filename}.pdf`, includeCharts, chartElements)
      onExportComplete?.()
    } catch (error) {
      console.error("Error exporting to PDF:", error)
      onExportComplete?.()
    }
  }

  const handleCSVExport = () => {
    try {
      onExportStart?.()
      exportToCSV(data, `${filename}.csv`)
      onExportComplete?.()
    } catch (error) {
      console.error("Error exporting to CSV:", error)
      onExportComplete?.()
    }
  }

  const handleExcelExport = () => {
    try {
      onExportStart?.()
      exportToExcel(data, `${filename}.xlsx`)
      onExportComplete?.()
    } catch (error) {
      console.error("Error exporting to Excel:", error)
      onExportComplete?.()
    }
  }

  const handleChartImageExport = async () => {
    if (!chartElementId) return
    try {
      onExportStart?.()
      const element = document.getElementById(chartElementId)
      if (element) {
        await exportChartAsImage(element, `${filename}-chart.png`)
      }
      onExportComplete?.()
    } catch (error) {
      console.error("Error exporting chart:", error)
      onExportComplete?.()
    }
  }

  return (
    <div className="flex items-center gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={handlePDFExport}>
            <FileText className="h-4 w-4 mr-2" />
            Export as PDF
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleCSVExport}>
            <FileSpreadsheet className="h-4 w-4 mr-2" />
            Export as CSV
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleExcelExport}>
            <FileSpreadsheet className="h-4 w-4 mr-2" />
            Export as Excel
          </DropdownMenuItem>
          {chartElementId && (
            <DropdownMenuItem onClick={handleChartImageExport}>
              <ImageIcon className="h-4 w-4 mr-2" />
              Export Chart as Image
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

