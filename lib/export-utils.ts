"use client"

import jsPDF from "jspdf"
import autoTable from "jspdf-autotable"
import * as XLSX from "xlsx"
import html2canvas from "html2canvas"

// Type declarations for jsPDF autoTable
declare module "jspdf" {
  interface jsPDF {
    lastAutoTable: {
      finalY: number
    }
  }
}

export interface ExportData {
  title: string
  headers: string[]
  rows: (string | number)[][]
  summary?: { label: string; value: string | number }[]
}

/**
 * Export data to PDF
 */
export async function exportToPDF(
  data: ExportData,
  filename: string = "report.pdf",
  includeCharts: boolean = false,
  chartElements?: HTMLElement[]
): Promise<void> {
  const doc = new jsPDF()
  const pageWidth = doc.internal.pageSize.getWidth()
  const margin = 14

  // Add title
  doc.setFontSize(18)
  doc.text(data.title, margin, 20)

  // Add date
  doc.setFontSize(10)
  doc.setTextColor(100, 100, 100)
  doc.text(`Generated: ${new Date().toLocaleString()}`, margin, 28)

  let yPosition = 35

  // Add summary if provided
  if (data.summary && data.summary.length > 0) {
    doc.setFontSize(12)
    doc.setTextColor(0, 0, 0)
    doc.text("Summary", margin, yPosition)
    yPosition += 8

    doc.setFontSize(10)
    data.summary.forEach((item) => {
      doc.text(`${item.label}: ${item.value}`, margin + 5, yPosition)
      yPosition += 6
    })
    yPosition += 5
  }

  // Add table
  autoTable(doc, {
    head: [data.headers],
    body: data.rows,
    startY: yPosition,
    margin: { left: margin, right: margin },
    styles: { fontSize: 9 },
    headStyles: { fillColor: [59, 130, 246], textColor: 255 },
    alternateRowStyles: { fillColor: [249, 250, 251] },
  })

  // Add charts if provided
  if (includeCharts && chartElements && chartElements.length > 0) {
    let currentY = (doc as any).lastAutoTable.finalY + 10

    for (const chartElement of chartElements) {
      if (currentY > doc.internal.pageSize.getHeight() - 50) {
        doc.addPage()
        currentY = 20
      }

      try {
        const canvas = await html2canvas(chartElement, {
          backgroundColor: "#ffffff",
          scale: 2,
          ignoreElements: (element) => false,
          useCORS: true,
          logging: false,
          onclone: (clonedDoc) => {
            // Remove any elements with unsupported CSS
            const style = clonedDoc.createElement("style")
            style.textContent = `
              * {
                color: rgb(0, 0, 0) !important;
                background-color: transparent !important;
              }
            `
            clonedDoc.head.appendChild(style)
          },
        })
        const imgData = canvas.toDataURL("image/png")
        const imgWidth = pageWidth - margin * 2
        const imgHeight = (canvas.height * imgWidth) / canvas.width

        if (currentY + imgHeight > doc.internal.pageSize.getHeight() - 20) {
          doc.addPage()
          currentY = 20
        }

        doc.addImage(imgData, "PNG", margin, currentY, imgWidth, imgHeight)
        currentY += imgHeight + 10
      } catch (error) {
        console.error("Error capturing chart:", error)
      }
    }
  }

  // Add page numbers
  const totalPages = doc.getNumberOfPages()
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i)
    doc.setFontSize(8)
    doc.setTextColor(100, 100, 100)
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - margin - 20, doc.internal.pageSize.getHeight() - 10)
  }

  doc.save(filename)
}

/**
 * Export data to CSV
 */
export function exportToCSV(data: ExportData, filename: string = "report.csv"): void {
  const csvContent = [
    data.title,
    `Generated: ${new Date().toLocaleString()}`,
    "",
    ...(data.summary
      ? [
          "Summary",
          ...data.summary.map((item) => `${item.label},${item.value}`),
          "",
        ]
      : []),
    data.headers.join(","),
    ...data.rows.map((row) => row.map((cell) => `"${cell}"`).join(",")),
  ].join("\n")

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
  const link = document.createElement("a")
  const url = URL.createObjectURL(blob)
  link.setAttribute("href", url)
  link.setAttribute("download", filename)
  link.style.visibility = "hidden"
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

/**
 * Export data to Excel
 */
/**
 * Sanitize data to prevent prototype pollution attacks
 * Converts all values to primitives and removes any __proto__ or constructor properties
 */
function sanitizeForExcel(data: any): any {
  if (data === null || data === undefined) {
    return data
  }
  
  if (typeof data === "string" || typeof data === "number" || typeof data === "boolean") {
    return data
  }
  
  if (Array.isArray(data)) {
    return data.map(item => sanitizeForExcel(item))
  }
  
  if (typeof data === "object") {
    const sanitized: any = {}
    for (const key in data) {
      // Skip prototype pollution vectors
      if (key === "__proto__" || key === "constructor" || key === "prototype") {
        continue
      }
      if (Object.prototype.hasOwnProperty.call(data, key)) {
        sanitized[key] = sanitizeForExcel(data[key])
      }
    }
    return sanitized
  }
  
  return String(data)
}

export function exportToExcel(data: ExportData, filename: string = "report.xlsx"): void {
  // Sanitize all input data to mitigate xlsx prototype pollution vulnerability
  // See: https://github.com/advisories/GHSA-4r6h-8v6p-xvw6
  const sanitizedData: ExportData = {
    title: sanitizeForExcel(data.title),
    headers: sanitizeForExcel(data.headers),
    rows: sanitizeForExcel(data.rows),
    summary: sanitizeForExcel(data.summary),
  }

  const workbook = XLSX.utils.book_new()

  // Summary sheet
  if (sanitizedData.summary && sanitizedData.summary.length > 0) {
    const summaryData = [
      [sanitizedData.title],
      [`Generated: ${new Date().toLocaleString()}`],
      [],
      ["Summary"],
      ...sanitizedData.summary.map((item: any) => [
        sanitizeForExcel(item.label),
        sanitizeForExcel(item.value),
      ]),
    ]
    const summarySheet = XLSX.utils.aoa_to_sheet(summaryData)
    XLSX.utils.book_append_sheet(workbook, summarySheet, "Summary")
  }

  // Data sheet
  const worksheetData = [
    sanitizedData.headers,
    ...sanitizedData.rows.map((row: any[]) => row.map(cell => sanitizeForExcel(cell))),
  ]
  const worksheet = XLSX.utils.aoa_to_sheet(worksheetData)
  XLSX.utils.book_append_sheet(workbook, worksheet, "Data")

  // Sanitize filename to prevent path traversal
  const sanitizedFilename = filename.replace(/[<>:"/\\|?*]/g, "_").substring(0, 255)
  XLSX.writeFile(workbook, sanitizedFilename)
}

/**
 * Export chart as image
 */
export async function exportChartAsImage(
  element: HTMLElement,
  filename: string = "chart.png"
): Promise<void> {
  try {
    const canvas = await html2canvas(element, {
      backgroundColor: "#ffffff",
      scale: 2,
      useCORS: true,
      logging: false,
      onclone: (clonedDoc) => {
        // Remove any elements with unsupported CSS (like lab() color functions)
        const style = clonedDoc.createElement("style")
        style.textContent = `
          * {
            color: rgb(0, 0, 0) !important;
          }
        `
        clonedDoc.head.appendChild(style)
      },
    })
    const imgData = canvas.toDataURL("image/png")

    const link = document.createElement("a")
    link.download = filename
    link.href = imgData
    link.click()
  } catch (error) {
    console.error("Error exporting chart:", error)
    throw error
  }
}

