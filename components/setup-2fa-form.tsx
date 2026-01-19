"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { setup2FA, verify2FASetup } from "@/app/actions/2fa"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Shield, Check, Copy, Download } from "lucide-react"
import Image from "next/image"
import toast from "react-hot-toast"

interface Setup2FAFormProps {
  onComplete?: () => void
}

export function Setup2FAForm({ onComplete }: Setup2FAFormProps = {}) {
  const [step, setStep] = useState<"setup" | "verify">("setup")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [setupData, setSetupData] = useState<{
    qrCodeUrl: string
    manualEntryKey: string
    backupCodes: string[]
  } | null>(null)
  const [verificationCode, setVerificationCode] = useState("")
  const [backupCodesVisible, setBackupCodesVisible] = useState(false)
  const router = useRouter()

  useEffect(() => {
    // Auto-start setup when component mounts
    handleStartSetup()
  }, [])

  async function handleStartSetup() {
    setLoading(true)
    setError("")

    try {
      const result = await setup2FA()
      if ('error' in result) {
        const errorMessage = result.error || "Failed to start 2FA setup"
        setError(errorMessage)
        toast.error(errorMessage)
      } else if ('success' in result && result.success && 'qrCodeUrl' in result) {
        setSetupData({
          qrCodeUrl: result.qrCodeUrl || "",
          manualEntryKey: result.manualEntryKey || "",
          backupCodes: result.backupCodes || [],
        })
        setStep("verify")
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to start 2FA setup"
      setError(errorMessage)
      toast.error(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  async function handleVerify() {
    if (!verificationCode || verificationCode.length !== 6) {
      setError("Please enter a valid 6-digit verification code")
      return
    }

    setLoading(true)
    setError("")

    try {
      const result = await verify2FASetup(verificationCode)
      if (result.error) {
        const errorMessage = result.error || "Failed to verify 2FA code"
        setError(errorMessage)
        toast.error(errorMessage)
        setLoading(false)
      } else if (result.success) {
        toast.success("2FA enabled successfully!")
        setBackupCodesVisible(true)
        // Call onComplete callback if provided, otherwise refresh
        if (onComplete) {
          setTimeout(() => {
            onComplete()
          }, 3000)
        } else {
          setTimeout(() => {
            router.refresh()
          }, 3000)
        }
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to verify 2FA"
      setError(errorMessage)
      toast.error(errorMessage)
      setLoading(false)
    }
  }

  function handleCopyBackupCodes() {
    if (!setupData) return
    const codesText = setupData.backupCodes.join("\n")
    navigator.clipboard.writeText(codesText)
    toast.success("Backup codes copied to clipboard")
  }

  function handleDownloadBackupCodes() {
    if (!setupData) return
    const codesText = setupData.backupCodes.join("\n")
    const blob = new Blob([codesText], { type: "text/plain" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "2fa-backup-codes.txt"
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    toast.success("Backup codes downloaded")
  }

  if (step === "setup" && !setupData) {
    return (
      <div className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <div className="flex items-center justify-center py-8">
          {loading ? (
            <div className="text-center space-y-2">
              <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto"></div>
              <p className="text-sm text-muted-foreground">Generating 2FA setup...</p>
            </div>
          ) : (
            <Button onClick={handleStartSetup} disabled={loading} className="cursor-pointer">
              <Shield className="h-4 w-4 mr-2" />
              Start 2FA Setup
            </Button>
          )}
        </div>
      </div>
    )
  }

  if (step === "verify" && setupData) {
    return (
      <div className="space-y-6">
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {!backupCodesVisible ? (
          <>
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold mb-2">Step 1: Scan QR Code</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Scan this QR code with your authenticator app (e.g., Google Authenticator, Authy, Microsoft Authenticator)
                </p>
                <div className="flex justify-center p-4 bg-muted rounded-lg">
                  <Image
                    src={setupData.qrCodeUrl}
                    alt="2FA QR Code"
                    width={200}
                    height={200}
                    className="border rounded"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Or enter this key manually:</Label>
                <div className="flex items-center gap-2">
                  <Input
                    value={setupData.manualEntryKey}
                    readOnly
                    className="font-mono text-sm cursor-pointer"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      navigator.clipboard.writeText(setupData.manualEntryKey)
                      toast.success("Key copied to clipboard")
                    }}
                    className="cursor-pointer"
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t">
                <h3 className="text-lg font-semibold">Step 2: Verify Setup</h3>
                <p className="text-sm text-muted-foreground">
                  Enter the 6-digit code from your authenticator app to verify the setup
                </p>
                <div className="flex gap-2">
                  <Input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    placeholder="000000"
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    className="text-center text-lg tracking-widest font-mono"
                    autoFocus
                  />
                  <Button
                    onClick={handleVerify}
                    disabled={loading || verificationCode.length !== 6}
                    className="cursor-pointer"
                  >
                    {loading ? "Verifying..." : "Verify"}
                  </Button>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="space-y-4">
            <Alert className="border-green-500 bg-green-50 dark:bg-green-950/20">
              <Check className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-800 dark:text-green-200">
                2FA has been successfully enabled!
              </AlertDescription>
            </Alert>

            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold mb-2">Backup Codes</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Save these backup codes in a safe place. You can use them to access your account if you lose access to your authenticator app.
                </p>
                <div className="p-4 bg-muted rounded-lg space-y-2">
                  {setupData.backupCodes.map((code, index) => (
                    <div key={index} className="font-mono text-sm">
                      {code}
                    </div>
                  ))}
                </div>
                <div className="flex gap-2 mt-4">
                  <Button
                    variant="outline"
                    onClick={handleCopyBackupCodes}
                    className="cursor-pointer"
                  >
                    <Copy className="h-4 w-4 mr-2" />
                    Copy Codes
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleDownloadBackupCodes}
                    className="cursor-pointer"
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Download
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    )
  }

  return null
}

