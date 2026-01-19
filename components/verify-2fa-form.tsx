"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { login } from "@/app/actions/auth"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { AuthLogo } from "@/components/auth-logo"
import { Shield, Key } from "lucide-react"

interface Verify2FAFormProps {
  userId: number
}

export function Verify2FAForm({ userId }: Verify2FAFormProps) {
  const [error, setError] = useState<string>("")
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      const twoFactorToken = (e.currentTarget.querySelector('[name="two_factor_token"]') as HTMLInputElement)?.value

      if (!twoFactorToken || twoFactorToken.length !== 6) {
        setError("Please enter a valid 6-digit verification code")
        setLoading(false)
        return
      }

      // Get stored credentials from sessionStorage
      const email = sessionStorage.getItem("2fa_email")
      const password = sessionStorage.getItem("2fa_password")

      if (!email || !password) {
        setError("Session expired. Please log in again.")
        sessionStorage.removeItem("2fa_email")
        sessionStorage.removeItem("2fa_password")
        router.push("/login")
        return
      }

      // Create form data for login with 2FA token
      const loginFormData = new FormData()
      loginFormData.append("email", email)
      loginFormData.append("password", password)
      loginFormData.append("two_factor_token", twoFactorToken)

      const result = await login(loginFormData)

      if (!result) {
        setError("No response from server. Please try again.")
        setLoading(false)
        return
      }

      if (result.error) {
        setError(result.error)
        setLoading(false)
        
        // If 2FA token is invalid, keep the form open
        if (result.code === "2FA_INVALID") {
          // Clear the input
          const tokenInput = e.currentTarget.querySelector('[name="two_factor_token"]') as HTMLInputElement
          if (tokenInput) tokenInput.value = ""
        } else {
          // Other errors - clear session and redirect
          sessionStorage.removeItem("2fa_email")
          sessionStorage.removeItem("2fa_password")
        }
      } else if (result.success) {
        // Clear stored credentials
        sessionStorage.removeItem("2fa_email")
        sessionStorage.removeItem("2fa_password")
        const redirectPath = result.redirect || "/dashboard"
        router.push(redirectPath)
        router.refresh()
      } else {
        // Unexpected response format
        console.error("[2FA] Unexpected login response:", result)
        setError("Unexpected response from server. Please try again.")
        setLoading(false)
      }
    } catch (err) {
      console.error("[2FA] Login error:", err)
      const errorMessage = err instanceof Error ? err.message : "An unexpected error occurred. Please try again."
      setError(errorMessage)
      setLoading(false)
    }
  }

  return (
    <Card className="w-full max-w-md border-2 shadow-2xl bg-card/95 backdrop-blur-sm">
      <CardHeader className="space-y-6 text-center pb-8 pt-8">
        <AuthLogo />
        <div className="space-y-2 pt-2">
          <div className="flex items-center justify-center gap-2">
            <Shield className="h-6 w-6 text-primary" />
            <CardTitle className="text-2xl font-bold tracking-tight">Two-Factor Authentication</CardTitle>
          </div>
          <CardDescription className="text-sm">
            Enter the 6-digit code from your authenticator app
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <Alert variant="destructive" className="animate-in fade-in-0">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label htmlFor="two_factor_token" className="text-sm font-medium">
              Verification Code
            </Label>
            <div className="relative">
              <Key className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="two_factor_token"
                name="two_factor_token"
                type="text"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                placeholder="000000"
                required
                disabled={loading}
                className="h-11 pl-10 text-center text-lg tracking-widest font-mono"
                autoFocus
                autoComplete="one-time-code"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Enter the 6-digit code from your authenticator app (e.g., Google Authenticator)
            </p>
          </div>


          <Button type="submit" className="w-full h-11 text-base font-semibold" disabled={loading}>
            {loading ? "Verifying..." : "Verify & Sign In"}
          </Button>
        </form>

        <div className="text-center space-y-2">
          <p className="text-xs text-muted-foreground">
            Lost access to your authenticator? Use a backup code instead.
          </p>
          <p className="text-xs text-muted-foreground">
            <a href="/login" className="text-primary hover:underline font-medium">
              Back to login
            </a>
          </p>
        </div>
      </CardContent>
    </Card>
  )
}

