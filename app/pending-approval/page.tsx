import type React from "react"
import { getCurrentUser } from "@/lib/auth"
import { redirect } from "next/navigation"
import { sql } from "@/lib/db"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Mail, Clock, AlertCircle, CheckCircle2 } from "lucide-react"
import Link from "next/link"

export const dynamic = 'force-dynamic'

export default async function PendingApprovalPage() {
  const user = await getCurrentUser()
  
  // If not logged in, redirect to login
  if (!user) {
    redirect("/login")
  }

  // Get user's verification and active status
  const userStatus = await sql`
    SELECT email_verified, is_active, email
    FROM users
    WHERE id = ${user.id}
    LIMIT 1
  ` as Array<{ email_verified: boolean | null; is_active: boolean; email: string }>

  const status = userStatus[0]
  
  // If already verified and active, redirect to dashboard
  if (status?.email_verified && status?.is_active) {
    redirect("/dashboard")
  }

  // If email not verified, redirect to verify-email
  if (!status?.email_verified) {
    redirect("/verify-email")
  }

  // Get tenant admin contact info
  const adminContacts = await sql`
    SELECT u.email, u.full_name
    FROM users u
    JOIN user_roles ur ON u.id = ur.user_id
    JOIN roles r ON ur.role_id = r.id
    WHERE u.tenant_id = ${user.tenant_id}
      AND u.is_active = true
      AND r.name = 'admin'
    LIMIT 3
  ` as Array<{ email: string; full_name: string }>

  const tenantInfo = await sql`
    SELECT name FROM tenants WHERE id = ${user.tenant_id} LIMIT 1
  ` as Array<{ name: string }>

  const tenantName = tenantInfo[0]?.name || "your organization"

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-primary/5 to-muted/30 p-4">
      <div className="w-full max-w-2xl">
        <Card>
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-yellow-100">
              <Clock className="h-8 w-8 text-yellow-600" />
            </div>
            <CardTitle className="text-2xl">Account Pending Approval</CardTitle>
            <CardDescription>
              Your email has been verified, but your account is waiting for administrator approval.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <div className="flex items-start gap-3 p-4 bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-200 dark:border-blue-800">
                <CheckCircle2 className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <p className="font-medium text-blue-900 dark:text-blue-100">Email Verified</p>
                  <p className="text-sm text-blue-700 dark:text-blue-300 mt-1">
                    Your email address ({status.email}) has been successfully verified.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-4 bg-yellow-50 dark:bg-yellow-950/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
                <Clock className="h-5 w-5 text-yellow-600 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <p className="font-medium text-yellow-900 dark:text-yellow-100">Awaiting Approval</p>
                  <p className="text-sm text-yellow-700 dark:text-yellow-300 mt-1">
                    An administrator from {tenantName} needs to approve your account before you can access the system.
                  </p>
                </div>
              </div>
            </div>

            {adminContacts.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Mail className="h-5 w-5 text-muted-foreground" />
                  <h3 className="font-semibold">Contact Your Administrator</h3>
                </div>
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">
                    If you need immediate access, you can contact one of the administrators:
                  </p>
                  <div className="space-y-2">
                    {adminContacts.map((admin, idx) => (
                      <div key={idx} className="p-3 bg-muted/50 rounded-lg">
                        <p className="font-medium">{admin.full_name}</p>
                        <a 
                          href={`mailto:${admin.email}`}
                          className="text-sm text-primary hover:underline"
                        >
                          {admin.email}
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="pt-4 border-t">
              <form action={async () => {
                "use server"
                const { revalidatePath } = await import("next/cache")
                revalidatePath("/pending-approval")
              }}>
                <div className="flex flex-col sm:flex-row gap-3">
                  <Button type="submit" variant="outline" className="flex-1 sm:flex-initial">
                    Check Status
                  </Button>
                  <Link href="/login" className="flex-1 sm:flex-initial">
                    <Button variant="default" className="w-full" type="button">
                      Back to Login
                    </Button>
                  </Link>
                </div>
              </form>
            </div>

            <div className="text-center pt-2">
              <p className="text-xs text-muted-foreground">
                You will receive an email notification once your account is approved.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

