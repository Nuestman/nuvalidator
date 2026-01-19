"use client"

import { useState } from "react"
import { updateTenant2FARequirement } from "@/app/actions/2fa"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Shield, AlertTriangle } from "lucide-react"
import toast from "react-hot-toast"
import { useRouter } from "next/navigation"

interface Tenant2FAToggleProps {
  tenantId: number
  require2FA: boolean
}

export function Tenant2FAToggle({ tenantId, require2FA: initialRequire2FA }: Tenant2FAToggleProps) {
  const [require2FA, setRequire2FA] = useState(initialRequire2FA)
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleToggle(checked: boolean) {
    setLoading(true)
    try {
      const result = await updateTenant2FARequirement(tenantId, checked)
      if (result.error) {
        toast.error(result.error)
        setRequire2FA(!checked) // Revert on error
      } else {
        setRequire2FA(checked)
        toast.success(checked ? "2FA requirement enabled for this tenant" : "2FA requirement disabled for this tenant")
        router.refresh()
      }
    } catch (error) {
      toast.error("Failed to update 2FA requirement")
      setRequire2FA(!checked) // Revert on error
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Two-Factor Authentication</CardTitle>
        <CardDescription>
          Require all users in this tenant to enable two-factor authentication
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {require2FA && (
          <Alert className="border-yellow-500 bg-yellow-50 dark:bg-yellow-950/20">
            <AlertTriangle className="h-4 w-4 text-yellow-600" />
            <AlertDescription className="text-yellow-800 dark:text-yellow-200">
              All users in this tenant will be required to set up 2FA. Existing users without 2FA will be prompted to set it up on their next login.
            </AlertDescription>
          </Alert>
        )}

        <div className="flex items-center justify-between p-4 border rounded-lg">
          <div className="space-y-0.5 flex-1">
            <Label htmlFor="require-2fa" className="text-base font-medium flex items-center gap-2 cursor-pointer">
              <Shield className="h-4 w-4" />
              Require 2FA for All Users
            </Label>
            <p className="text-sm text-muted-foreground">
              When enabled, all users in this tenant must set up two-factor authentication
            </p>
          </div>
          <Switch
            id="require-2fa"
            checked={require2FA}
            onCheckedChange={handleToggle}
            disabled={loading}
            className="cursor-pointer"
          />
        </div>
      </CardContent>
    </Card>
  )
}

