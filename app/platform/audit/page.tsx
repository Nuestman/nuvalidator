import { getPlatformAuditLogs } from "@/app/actions/platform"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { format } from "date-fns"

export const dynamic = 'force-dynamic'

export default async function PlatformAuditPage() {
  const { logs, total } = await getPlatformAuditLogs(100)

  const getActionBadge = (action: string) => {
    if (action.includes("APPROVED")) {
      return <Badge variant="default" className="bg-green-600">Approved</Badge>
    }
    if (action.includes("REJECTED")) {
      return <Badge variant="destructive">Rejected</Badge>
    }
    if (action.includes("ACTIVATED")) {
      return <Badge variant="default" className="bg-blue-600">Activated</Badge>
    }
    if (action.includes("DEACTIVATED")) {
      return <Badge variant="secondary">Deactivated</Badge>
    }
    if (action.includes("DELETED")) {
      return <Badge variant="destructive">Deleted</Badge>
    }
    if (action.includes("UPDATED")) {
      return <Badge variant="outline">Updated</Badge>
    }
    return <Badge variant="outline">{action}</Badge>
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold">Platform Audit Logs</h1>
        <p className="text-muted-foreground mt-2">
          System-level actions performed by platform administrators
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Audit Logs</CardTitle>
          <CardDescription>
            {total} total log{total !== 1 ? 's' : ''} recorded
          </CardDescription>
        </CardHeader>
        <CardContent>
          {logs.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p>No audit logs found</p>
            </div>
          ) : (
            <div className="space-y-4">
              {logs.map((log) => (
                <div
                  key={log.id}
                  className="border rounded-lg p-4 hover:bg-accent/50 transition-colors cursor-pointer"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      {getActionBadge(log.action)}
                      <span className="text-sm text-muted-foreground">
                        {log.system_user_name || log.system_user_email || `User ${log.system_user_id}`}
                      </span>
                    </div>
                    <span className="text-sm text-muted-foreground">
                      {format(new Date(log.created_at), "PPpp")}
                    </span>
                  </div>
                  
                  <div className="text-sm space-y-1">
                    <div>
                      <span className="font-medium">Target:</span>{" "}
                      {log.target_type} {log.target_id && `#${log.target_id}`}
                    </div>
                    {log.ip_address && (
                      <div>
                        <span className="font-medium">IP:</span> {log.ip_address}
                      </div>
                    )}
                  </div>

                  {(log.old_values || log.new_values) && (
                    <details className="mt-3">
                      <summary className="text-sm font-medium cursor-pointer text-muted-foreground">
                        View Changes
                      </summary>
                      <div className="mt-2 space-y-2 text-sm">
                        {log.old_values && (
                          <div>
                            <span className="font-medium text-destructive">Old Values:</span>
                            <pre className="mt-1 p-2 bg-muted rounded text-xs overflow-auto">
                              {JSON.stringify(log.old_values, null, 2)}
                            </pre>
                          </div>
                        )}
                        {log.new_values && (
                          <div>
                            <span className="font-medium text-green-600">New Values:</span>
                            <pre className="mt-1 p-2 bg-muted rounded text-xs overflow-auto">
                              {JSON.stringify(log.new_values, null, 2)}
                            </pre>
                          </div>
                        )}
                      </div>
                    </details>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

