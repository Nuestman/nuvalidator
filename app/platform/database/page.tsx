import { getDatabaseOverview, listMigrations, listBackups, getSchemaInfo } from "@/app/actions/database"
import { DatabaseManagementClient } from "@/components/platform/database-management-client"

export const dynamic = 'force-dynamic'

export default async function DatabaseManagementPage() {
  const overview = await getDatabaseOverview()
  const migrations = await listMigrations()
  const backups = await listBackups()
  const schema = await getSchemaInfo()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold">Database Management</h1>
        <p className="text-muted-foreground mt-2">
          Manage database migrations, backups, exports, and schema inspection
        </p>
      </div>

      <DatabaseManagementClient
        overview={overview}
        migrations={migrations}
        backups={backups}
        schema={schema}
      />
    </div>
  )
}

