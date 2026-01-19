"use client"

import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { get2FAStatus, disable2FAForUser } from "@/app/actions/2fa"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Shield, AlertTriangle, CheckCircle2 } from "lucide-react"
import { Setup2FAForm } from "@/components/setup-2fa-form"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import toast from "react-hot-toast"

// 2FA is now optional for all users

export function Manage2FAForm() {
  const [status, setStatus] = useState<{
    enabled: boolean
    verified: boolean
    backupCodesCount: number
    isRequired: boolean
  } | null>(null)
  const [loading, setLoading] = useState(true)
  const [disabling, setDisabling] = useState(false)
  const [showSetup, setShowSetup] = useState(false)
  const router = useRouter()
  const searchParams = useSearchParams()
  const setup2FA = searchParams.get("setup2fa") === "true"

  useEffect(() => {
    loadStatus()
  }, [])

  useEffect(() => {
    // If 2FA is required but not enabled, show setup automatically
    if (setup2FA || (status?.isRequired && !status?.enabled)) {
      setShowSetup(true)
    }
  }, [setup2FA, status])

  async function loadStatus() {
    setLoading(true)
    try {
      const result = await get2FAStatus()
      if (result.success) {
        setStatus({
          enabled: result.enabled || false,
          verified: result.verified || false,
          backupCodesCount: result.backupCodesCount || 0,
          isRequired: result.isRequired || false,
        })
      }
    } catch (error) {
      console.error("Failed to load 2FA status:", error)
    } finally {
      setLoading(false)
    }
  }

  async function handleDisable() {
    setDisabling(true)
    try {
      const result = await disable2FAForUser()
      if (result.error) {
        toast.error(result.error)
      } else {
        toast.success("2FA has been disabled")
        await loadStatus()
        router.refresh()
      }
    } catch (error) {
      toast.error("Failed to disable 2FA")
    } finally {
      setDisabling(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full"></div>
      </div>
    )
  }

  if (!status) {
    return null
  }

  // Show toggle interface
  if (!showSetup) {
    return (
      <div className="space-y-4">
        {status.isRequired && !status.enabled && (
          <Alert className="border-yellow-500 bg-yellow-50 dark:bg-yellow-950/20">
            <AlertTriangle className="h-4 w-4 text-yellow-600" />
            <AlertDescription className="text-yellow-800 dark:text-yellow-200">
              <strong>Two-factor authentication is required for your account.</strong> Please enable 2FA below.
            </AlertDescription>
          </Alert>
        )}
        
        <div className="flex items-center justify-between p-4 border rounded-lg">
          <div className="space-y-0.5 flex-1">
            <Label htmlFor="enable-2fa" className="text-base font-medium flex items-center gap-2 cursor-pointer">
              <Shield className="h-4 w-4" />
              Enable Two-Factor Authentication
            </Label>
            <p className="text-sm text-muted-foreground">
              Add an extra layer of security to your account (optional)
            </p>
          </div>
          <Switch
            id="enable-2fa"
            checked={status?.enabled || false}
            onCheckedChange={(checked) => {
              if (checked) {
                setShowSetup(true)
              } else if (!status?.isRequired) {
                // Only allow disabling if not required
                handleDisable()
              }
            }}
            disabled={loading || (status?.isRequired && !status?.enabled)}
            className="cursor-pointer"
          />
        </div>

        {status?.enabled && (
          <div className="p-4 bg-muted rounded-lg space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Status</p>
                <p className="text-sm text-muted-foreground">2FA is protecting your account</p>
              </div>
              <CheckCircle2 className="h-5 w-5 text-green-600" />
            </div>
            <div className="flex items-center justify-between pt-2 border-t">
              <div>
                <p className="font-medium">Backup Codes</p>
                <p className="text-sm text-muted-foreground">
                  {status.backupCodesCount} backup code{status.backupCodesCount !== 1 ? "s" : ""} remaining
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    )
  }

  // Show setup interface when toggle is on or 2FA is required
  return (
    <div className="space-y-4">
      {status?.isRequired && !status?.enabled && (
        <Alert className="border-yellow-500 bg-yellow-50 dark:bg-yellow-950/20">
          <AlertTriangle className="h-4 w-4 text-yellow-600" />
          <AlertDescription className="text-yellow-800 dark:text-yellow-200">
            <strong>Two-factor authentication is required for your account.</strong> Please complete the setup below.
          </AlertDescription>
        </Alert>
      )}
      {setup2FA && (
        <Alert className="border-blue-500 bg-blue-50 dark:bg-blue-950/20">
          <AlertDescription className="text-blue-800 dark:text-blue-200">
            You were redirected here because 2FA is required for your account. Please set it up now.
          </AlertDescription>
        </Alert>
      )}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-semibold">2FA Setup</h3>
          <p className="text-sm text-muted-foreground">Complete the setup to enable two-factor authentication</p>
        </div>
        {!status?.isRequired && (
          <Button
            variant="outline"
            onClick={() => setShowSetup(false)}
            className="cursor-pointer"
          >
            Cancel
          </Button>
        )}
      </div>
      <Setup2FAForm />
    </div>
  )

  // This should not be reached if status.enabled is true and showSetup is false
  // But keeping it as fallback
  return null
}

