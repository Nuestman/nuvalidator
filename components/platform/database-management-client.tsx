"use client"

import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Database,
  Play,
  Download,
  Upload,
  FileText,
  AlertTriangle,
  CheckCircle2,
  Clock,
  RefreshCw,
  Eye,
  FileUp,
} from "lucide-react"
import { toast } from "sonner"
import { format } from "date-fns"

interface DatabaseOverview {
  environment: string
  provider: string
  databaseName: string
  databaseUser: string
  version: string
  size: string
  sizeBytes: number
  tableCount: number
  rowCount: number
  lastBackup: Date | null
  latestMigration: string
}

interface Migration {
  name: string
  version: number
  description: string
  status: "applied" | "pending" | "failed"
}

interface Backup {
  id: number
  backupId: string
  timestamp: Date
  size: string
  type: string
  filePath: string | null
}

interface SchemaTable {
  name: string
  columnCount: number
  columns: Array<{
    name: string
    type: string
    nullable: boolean
    default: string | null
  }>
  indexes: Array<{
    name: string
    definition: string
  }>
  foreignKeys: Array<{
    constraintName: string
    column: string
    referencesTable: string
    referencesColumn: string
  }>
  isTenantScoped: boolean
}

interface DatabaseManagementClientProps {
  overview: DatabaseOverview
  migrations: Migration[]
  backups: Backup[]
  schema: SchemaTable[]
}

export function DatabaseManagementClient({
  overview: initialOverview,
  migrations: initialMigrations,
  backups: initialBackups,
  schema: initialSchema,
}: DatabaseManagementClientProps) {
  const [overview, setOverview] = useState(initialOverview)
  const [migrations, setMigrations] = useState(initialMigrations)
  const [backups, setBackups] = useState(initialBackups)
  const [schema] = useState(initialSchema)
  const [loading, setLoading] = useState<string | null>(null)

  // Migration dialog state
  const [migrationDialog, setMigrationDialog] = useState<{
    open: boolean
    migration: Migration | null
  }>({ open: false, migration: null })

  // Backup dialog state
  const [backupDialog, setBackupDialog] = useState<{
    open: boolean
    type: "schema" | "full"
  }>({ open: false, type: "full" })

  // Export dialog state
  const [exportDialog, setExportDialog] = useState<{
    open: boolean
    type: "schema" | "full"
  }>({ open: false, type: "full" })

  // Restore dialog state
  const [restoreDialog, setRestoreDialog] = useState<{
    open: boolean
    backup: Backup | null
    confirmation: string
  }>({ open: false, backup: null, confirmation: "" })

  // Upload migration dialog state
  const [uploadDialog, setUploadDialog] = useState<{
    open: boolean
    file: File | null
    runAfterUpload: boolean
  }>({ open: false, file: null, runAfterUpload: true })

  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleRunMigration = async (migration: Migration) => {
    setLoading(`migration-${migration.name}`)
    try {
      const response = await fetch("/api/database/migrate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ migrationName: migration.name }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || "Failed to run migration")
      }

      toast.success(result.message || "Migration executed successfully")
      
      // Refresh migrations list
      await refreshMigrationsList()
    } catch (error: any) {
      toast.error(error.message || "Failed to run migration")
    } finally {
      setLoading(null)
      setMigrationDialog({ open: false, migration: null })
    }
  }
  
  const refreshMigrationsList = async () => {
    try {
      const migrationsResponse = await fetch("/api/database/migrations")
      const migrationsData = await migrationsResponse.json()
      if (migrationsData.migrations) {
        setMigrations(migrationsData.migrations)
      }
    } catch (error) {
      console.error("Failed to refresh migrations list:", error)
    }
  }

  const handleCreateBackup = async () => {
    setLoading("backup")
    try {
      const response = await fetch("/api/database/backup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: backupDialog.type }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Failed to create backup")
      }

      // Get filename from Content-Disposition header or generate one
      const contentDisposition = response.headers.get("Content-Disposition")
      const filenameMatch = contentDisposition?.match(/filename="(.+)"/)
      const filename = filenameMatch ? filenameMatch[1] : `backup_${backupDialog.type}_${Date.now()}.sql`

      // Get the file content as blob
      const blob = await response.blob()
      
      // Create download link and trigger download
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      toast.success(`Backup downloaded: ${filename}`)
      
      // Refresh backups list
      const backupsResponse = await fetch("/api/database/backups")
      const backupsData = await backupsResponse.json()
      if (backupsData.backups) {
        setBackups(backupsData.backups)
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to create backup")
    } finally {
      setLoading(null)
      setBackupDialog({ open: false, type: "full" })
    }
  }

  const handleExport = async () => {
    setLoading("export")
    try {
      const response = await fetch("/api/database/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: exportDialog.type }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Failed to export database")
      }

      // Get filename from Content-Disposition header or generate one
      const contentDisposition = response.headers.get("Content-Disposition")
      const filenameMatch = contentDisposition?.match(/filename="(.+)"/)
      const filename = filenameMatch ? filenameMatch[1] : `database_export_${Date.now()}.sql`

      // Get the file content as blob
      const blob = await response.blob()
      
      // Create download link and trigger download
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      toast.success(`Export downloaded: ${filename}`)
    } catch (error: any) {
      toast.error(error.message || "Failed to export database")
    } finally {
      setLoading(null)
      setExportDialog({ open: false, type: "full" })
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      if (!file.name.endsWith(".sql")) {
        toast.error("Invalid file type. Only .sql files are allowed.")
        return
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error("File size exceeds maximum allowed size (5MB)")
        return
      }
      setUploadDialog({ open: true, file, runAfterUpload: true })
    }
  }

  const handleUploadMigration = async () => {
    if (!uploadDialog.file) {
      toast.error("No file selected")
      return
    }

    setLoading("upload-migration")
    try {
      const formData = new FormData()
      formData.append("file", uploadDialog.file)
      formData.append("runAfterUpload", uploadDialog.runAfterUpload.toString())

      const response = await fetch("/api/database/upload-migration", {
        method: "POST",
        body: formData,
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || "Failed to upload migration file")
      }

      if (result.executed) {
        toast.success(result.message || "Migration uploaded and executed successfully")
      } else if (result.executionError) {
        toast.warning(result.message || "Migration uploaded but execution failed")
      } else {
        toast.success(result.message || "Migration file uploaded successfully")
      }

      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = ""
      }

      // Refresh migrations list
      await refreshMigrationsList()

      // Close dialog
      setUploadDialog({ open: false, file: null, runAfterUpload: true })
    } catch (error: any) {
      toast.error(error.message || "Failed to upload migration file")
    } finally {
      setLoading(null)
    }
  }

  const handleRestore = async () => {
    if (restoreDialog.confirmation !== "RESTORE") {
      toast.error("Please type 'RESTORE' exactly to confirm")
      return
    }

    if (!restoreDialog.backup) {
      toast.error("No backup selected")
      return
    }

    setLoading("restore")
    try {
      const response = await fetch("/api/database/restore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          backupId: restoreDialog.backup.backupId,
          confirmation: restoreDialog.confirmation,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || "Failed to start restore")
      }

      toast.success(result.message || "Restore operation started")
    } catch (error: any) {
      toast.error(error.message || "Failed to start restore")
    } finally {
      setLoading(null)
      setRestoreDialog({ open: false, backup: null, confirmation: "" })
    }
  }

  return (
    <>
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="migrations">Migrations</TabsTrigger>
          <TabsTrigger value="backups">Backups</TabsTrigger>
          <TabsTrigger value="exports">Exports</TabsTrigger>
          <TabsTrigger value="restore">Restore</TabsTrigger>
          <TabsTrigger value="schema">Schema</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview">
          <Card>
            <CardHeader>
              <CardTitle>Database Overview</CardTitle>
              <CardDescription>
                Current database status and statistics (read-only)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">Environment</p>
                  <Badge variant={overview.environment === "Production" ? "destructive" : "secondary"}>
                    {overview.environment}
                  </Badge>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">Provider</p>
                  <p className="text-sm">{overview.provider}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">Database Name</p>
                  <p className="text-sm font-mono">{overview.databaseName}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">User</p>
                  <p className="text-sm font-mono">{overview.databaseUser}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">Size</p>
                  <p className="text-sm">{overview.size}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">Tables</p>
                  <p className="text-sm">{overview.tableCount}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">Total Rows</p>
                  <p className="text-sm">{overview.rowCount.toLocaleString()}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">Last Backup</p>
                  <p className="text-sm">
                    {overview.lastBackup
                      ? format(new Date(overview.lastBackup), "PPpp")
                      : "Never"}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">Latest Migration</p>
                  <p className="text-sm font-mono text-xs">{overview.latestMigration}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Migrations Tab */}
        <TabsContent value="migrations">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Migration Management</CardTitle>
                  <CardDescription>
                    View and run database migrations
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".sql"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  <Button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={loading === "upload-migration"}
                    variant="outline"
                  >
                    {loading === "upload-migration" ? (
                      <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <FileUp className="h-4 w-4 mr-2" />
                    )}
                    Upload Migration
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {migrations.map((migration) => (
                  <div
                    key={migration.name}
                    className="border rounded-lg p-4 flex items-center justify-between"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-medium">{migration.description}</p>
                        <Badge
                          variant={
                            migration.status === "applied"
                              ? "default"
                              : migration.status === "failed"
                              ? "destructive"
                              : "secondary"
                          }
                        >
                          {migration.status}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground font-mono">
                        {migration.name}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {migration.status === "pending" && (
                        <Button
                          size="sm"
                          onClick={() => setMigrationDialog({ open: true, migration })}
                          disabled={loading === `migration-${migration.name}`}
                        >
                          {loading === `migration-${migration.name}` ? (
                            <RefreshCw className="h-4 w-4 animate-spin" />
                          ) : (
                            <Play className="h-4 w-4" />
                          )}
                        </Button>
                      )}
                      {migration.status === "applied" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setMigrationDialog({ open: true, migration })}
                          disabled={loading === `migration-${migration.name}`}
                          title="Re-run migration (idempotent - safe to run again)"
                        >
                          {loading === `migration-${migration.name}` ? (
                            <RefreshCw className="h-4 w-4 animate-spin" />
                          ) : (
                            <RefreshCw className="h-4 w-4" />
                          )}
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Backups Tab */}
        <TabsContent value="backups">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Backup Management</CardTitle>
                  <CardDescription>
                    Create and manage database backups
                  </CardDescription>
                </div>
                <Button
                  onClick={() => setBackupDialog({ open: true, type: "full" })}
                  disabled={loading === "backup"}
                >
                  {loading === "backup" ? (
                    <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Database className="h-4 w-4 mr-2" />
                  )}
                  Create Backup
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {backups.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <p>No backups found</p>
                  </div>
                ) : (
                  backups.map((backup) => (
                    <div
                      key={backup.id}
                      className="border rounded-lg p-4 flex items-center justify-between"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-medium">{backup.backupId}</p>
                          <Badge variant="outline">{backup.type}</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {format(new Date(backup.timestamp), "PPpp")} • {backup.size}
                        </p>
                        {backup.filePath && (
                          <p className="text-xs text-muted-foreground font-mono mt-1">
                            {backup.filePath}
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground mt-1 italic">
                          Note: Backup was downloaded when created. This is a record only.
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Exports Tab */}
        <TabsContent value="exports">
          <Card>
            <CardHeader>
              <CardTitle>Export Database</CardTitle>
              <CardDescription>
                Export schema or full database for external backup
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Schema Only</CardTitle>
                    <CardDescription>
                      Export database structure without data
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button
                      onClick={() => setExportDialog({ open: true, type: "schema" })}
                      disabled={loading === "export"}
                      className="w-full"
                    >
                      {loading === "export" ? (
                        <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                      ) : (
                        <Download className="h-4 w-4 mr-2" />
                      )}
                      Export Schema
                    </Button>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Full Database</CardTitle>
                    <CardDescription>
                      Export schema and all data
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button
                      onClick={() => setExportDialog({ open: true, type: "full" })}
                      disabled={loading === "export"}
                      className="w-full"
                    >
                      {loading === "export" ? (
                        <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                      ) : (
                        <Download className="h-4 w-4 mr-2" />
                      )}
                      Export Full Database
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Restore Tab */}
        <TabsContent value="restore">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-destructive">
                <AlertTriangle className="h-5 w-5" />
                Restore Database
              </CardTitle>
              <CardDescription>
                Restore database from a backup (DANGEROUS - Use with extreme caution)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {backups.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <p>No backups available for restore</p>
                  </div>
                ) : (
                  backups.map((backup) => (
                    <div
                      key={backup.id}
                      className="border rounded-lg p-4 flex items-center justify-between"
                    >
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-medium">{backup.backupId}</p>
                          <Badge variant="outline">{backup.type}</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {format(new Date(backup.timestamp), "PPpp")} • {backup.size}
                        </p>
                      </div>
                      <Button
                        variant="destructive"
                        onClick={() => setRestoreDialog({ open: true, backup, confirmation: "" })}
                        disabled={loading === "restore"}
                      >
                        Restore
                      </Button>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Schema Tab */}
        <TabsContent value="schema">
          <Card>
            <CardHeader>
              <CardTitle>Schema Inspection</CardTitle>
              <CardDescription>
                View database schema structure (read-only)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {schema.map((table) => (
                  <details key={table.name} className="border rounded-lg p-4">
                    <summary className="cursor-pointer font-medium flex items-center gap-2">
                      <Eye className="h-4 w-4" />
                      {table.name}
                      {table.isTenantScoped && (
                        <Badge variant="outline" className="text-xs">
                          Tenant-scoped
                        </Badge>
                      )}
                      <span className="text-sm text-muted-foreground font-normal">
                        ({table.columnCount} columns)
                      </span>
                    </summary>
                    <div className="mt-4 space-y-4">
                      <div>
                        <h4 className="font-medium mb-2">Columns</h4>
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="border-b">
                                <th className="text-left p-2">Name</th>
                                <th className="text-left p-2">Type</th>
                                <th className="text-left p-2">Nullable</th>
                                <th className="text-left p-2">Default</th>
                              </tr>
                            </thead>
                            <tbody>
                              {table.columns.map((col) => (
                                <tr key={col.name} className="border-b">
                                  <td className="p-2 font-mono">{col.name}</td>
                                  <td className="p-2 font-mono text-xs">{col.type}</td>
                                  <td className="p-2">
                                    {col.nullable ? (
                                      <Badge variant="outline">Yes</Badge>
                                    ) : (
                                      <Badge variant="secondary">No</Badge>
                                    )}
                                  </td>
                                  <td className="p-2 font-mono text-xs">
                                    {col.default || "-"}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                      {table.foreignKeys.length > 0 && (
                        <div>
                          <h4 className="font-medium mb-2">Foreign Keys</h4>
                          <div className="space-y-1">
                            {table.foreignKeys.map((fk) => (
                              <p key={fk.constraintName} className="text-sm font-mono text-xs">
                                {fk.column} → {fk.referencesTable}.{fk.referencesColumn}
                              </p>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </details>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Migration Confirmation Dialog */}
      <AlertDialog open={migrationDialog.open} onOpenChange={(open) => setMigrationDialog({ open, migration: migrationDialog.migration })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {migrationDialog.migration?.status === "applied" ? "Re-run Migration" : "Run Migration"}
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div>
                <p>
                  You are about to {migrationDialog.migration?.status === "applied" ? "re-run" : "run"} migration{" "}
                  <strong>{migrationDialog.migration?.name}</strong> on the{" "}
                  <strong className={overview.environment === "Production" ? "text-destructive" : ""}>
                    {overview.environment}
                  </strong>{" "}
                  database.
                </p>
                {migrationDialog.migration?.status === "applied" && (
                  <p className="mt-2 text-sm text-amber-600 dark:text-amber-400">
                    ⚠️ This migration has already been applied. Re-running is safe for idempotent migrations.
                  </p>
                )}
                <p className="mt-2">
                  This action will modify the database schema. Are you sure you want to continue?
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => migrationDialog.migration && handleRunMigration(migrationDialog.migration)}
              className="bg-primary"
            >
              {migrationDialog.migration?.status === "applied" ? "Re-run Migration" : "Run Migration"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Backup Confirmation Dialog */}
      <AlertDialog open={backupDialog.open} onOpenChange={(open) => setBackupDialog({ open, type: backupDialog.type })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Create Backup</AlertDialogTitle>
            <AlertDialogDescription>
              You are about to create a <strong>{backupDialog.type}</strong> backup of the{" "}
              <strong className={overview.environment === "Production" ? "text-destructive" : ""}>
                {overview.environment}
              </strong>{" "}
              database.
              <br />
              <br />
              This operation may impact database performance during execution. Continue?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleCreateBackup} className="bg-primary">
              Create Backup
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Export Confirmation Dialog */}
      <AlertDialog open={exportDialog.open} onOpenChange={(open) => setExportDialog({ open, type: exportDialog.type })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Export Database</AlertDialogTitle>
            <AlertDialogDescription>
              You are about to export <strong>{exportDialog.type === "schema" ? "schema only" : "full database"}</strong> from the{" "}
              <strong className={overview.environment === "Production" ? "text-destructive" : ""}>
                {overview.environment}
              </strong>{" "}
              database.
              <br />
              <br />
              The export will be logged for audit purposes.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleExport} className="bg-primary">
              Export
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Upload Migration Dialog */}
      <AlertDialog open={uploadDialog.open} onOpenChange={(open) => setUploadDialog({ open, file: uploadDialog.file, runAfterUpload: uploadDialog.runAfterUpload })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Upload Migration File</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-4">
                <p>
                  <strong>File:</strong> {uploadDialog.file?.name}
                  <br />
                  <strong>Size:</strong> {uploadDialog.file ? (uploadDialog.file.size / 1024).toFixed(2) + " KB" : ""}
                </p>
                <p>
                  You are about to upload and {uploadDialog.runAfterUpload ? "execute" : "save"} this migration file on the{" "}
                  <strong className={overview.environment === "Production" ? "text-destructive" : ""}>
                    {overview.environment}
                  </strong>{" "}
                  database.
                </p>
                <div className="pt-2 space-y-2">
                  <Label htmlFor="run-after-upload" className="flex items-center gap-2 cursor-pointer">
                    <input
                      id="run-after-upload"
                      type="checkbox"
                      checked={uploadDialog.runAfterUpload}
                      onChange={(e) => setUploadDialog({ ...uploadDialog, runAfterUpload: e.target.checked })}
                      className="h-4 w-4 rounded border-gray-300"
                    />
                    <span>Run migration immediately after upload</span>
                  </Label>
                </div>
                {uploadDialog.runAfterUpload && (
                  <p className="text-sm text-amber-600 dark:text-amber-400">
                    ⚠️ The migration will be executed immediately after upload.
                  </p>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleUploadMigration}
              className="bg-primary"
              disabled={loading === "upload-migration"}
            >
              {loading === "upload-migration" ? (
                <RefreshCw className="h-4 w-4 animate-spin mr-2" />
              ) : null}
              {uploadDialog.runAfterUpload ? "Upload & Run" : "Upload"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Restore Confirmation Dialog */}
      <AlertDialog open={restoreDialog.open} onOpenChange={(open) => setRestoreDialog({ open, backup: restoreDialog.backup, confirmation: "" })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-destructive">DANGER: Restore Database</AlertDialogTitle>
            <AlertDialogDescription className="space-y-4">
              <div>
                <strong className="text-destructive">WARNING:</strong> This action will permanently modify the{" "}
                <strong className="text-destructive">{overview.environment}</strong> database.
              </div>
              <div>
                You are about to restore from backup: <strong>{restoreDialog.backup?.backupId}</strong>
                <br />
                Created: {restoreDialog.backup && format(new Date(restoreDialog.backup.timestamp), "PPpp")}
                <br />
                Size: {restoreDialog.backup?.size}
              </div>
              <div>
                This operation is <strong className="text-destructive">IRREVERSIBLE</strong> and may result in data loss.
              </div>
              <div className="pt-2">
                <Label htmlFor="restore-confirmation">
                  Type <strong>RESTORE</strong> to confirm:
                </Label>
                <Input
                  id="restore-confirmation"
                  value={restoreDialog.confirmation}
                  onChange={(e) => setRestoreDialog({ ...restoreDialog, confirmation: e.target.value })}
                  className="mt-2 font-mono"
                  placeholder="RESTORE"
                  autoFocus={false}
                />
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleRestore}
              className="bg-destructive hover:bg-destructive/90"
              disabled={restoreDialog.confirmation !== "RESTORE" || loading === "restore"}
            >
              {loading === "restore" ? (
                <RefreshCw className="h-4 w-4 animate-spin mr-2" />
              ) : null}
              Restore Database
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

