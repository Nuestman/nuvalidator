"use client"

import type React from "react"
import { useState } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import Link from "next/link"
import { login } from "@/app/actions/auth"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { AuthLogo } from "@/components/auth-logo"

export function LoginForm() {
  const [error, setError] = useState<string>("")
  const [loading, setLoading] = useState(false)
  const searchParams = useSearchParams()
  const router = useRouter()
  const redirectTo = searchParams.get("redirect")

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError("")
    setLoading(true)

    // Capture form values BEFORE async operations to avoid losing reference
    const form = e.currentTarget
    if (!form) {
      console.error("[LoginForm] Form is null")
      setError("Form submission error. Please try again.")
      setLoading(false)
      return
    }

    const emailInput = form.querySelector('[name="email"]') as HTMLInputElement
    const passwordInput = form.querySelector('[name="password"]') as HTMLInputElement
    const email = emailInput?.value || ""
    const password = passwordInput?.value || ""

    if (!email || !password) {
      setError("Email and password are required")
      setLoading(false)
      return
    }

    try {
      const formData = new FormData(form)
      if (redirectTo) {
        formData.append("redirect", redirectTo)
      }
      
      const result = await login(formData)
      console.log("[LoginForm] Login result:", result)

      // Handle 2FA required FIRST - this is not an error, just a redirect
      if (result && result.code === "2FA_REQUIRED" && result.userId) {
        console.log("[LoginForm] 2FA required, redirecting to verify-2fa page, userId:", result.userId)
        console.log("[LoginForm] Email found:", !!email, "Password found:", !!password)
        
        // Store credentials temporarily in sessionStorage for 2FA verification
        if (email && password) {
          try {
            sessionStorage.setItem("2fa_email", email)
            sessionStorage.setItem("2fa_password", password)
            console.log("[LoginForm] Credentials stored, redirecting to /verify-2fa")
            setLoading(false) // Stop loading before redirect
            router.push(`/verify-2fa?userId=${result.userId}`)
            return // Exit early - don't treat this as an error
          } catch (redirectError) {
            console.error("[LoginForm] Error during redirect:", redirectError)
            setError("Failed to redirect to 2FA verification page")
            setLoading(false)
            return
          }
        } else {
          console.error("[LoginForm] Failed to get email/password from form")
          setError("Failed to store credentials for 2FA verification")
          setLoading(false)
          return
        }
      }

      if (result?.error) {
        setError(result.error)
        setLoading(false)
        
        // If email not verified, redirect to verification page
        if (result.code === "EMAIL_NOT_VERIFIED") {
          router.push("/verify-email")
        }
        
        // If account pending approval, redirect to pending approval page
        if (result.code === "ACCOUNT_PENDING_APPROVAL") {
          router.push("/pending-approval")
        }
      } else if (result?.success) {
        // Handle redirect on client side to avoid NEXT_REDIRECT error
        const redirectPath = result.redirect || redirectTo || "/dashboard"
        router.push(redirectPath)
        router.refresh()
      } else {
        // Unexpected response
        console.error("[LoginForm] Unexpected response:", result)
        setError("Unexpected response from server")
        setLoading(false)
      }
    } catch (err) {
      console.error("[LoginForm] Login error:", err)
      // Ignore NEXT_REDIRECT errors as they're expected behavior
      if (err instanceof Error && err.message === "NEXT_REDIRECT") {
        // This is expected - Next.js uses this internally for redirects
        return
      }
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
          <CardTitle className="text-2xl font-bold tracking-tight">Welcome Back</CardTitle>
          <CardDescription className="text-sm">
            Sign in to continue to your dashboard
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
            <Label htmlFor="email" className="text-sm font-medium">
              Email Address
            </Label>
            <Input
              id="email"
              name="email"
              type="email"
              placeholder="you@example.com"
              required
              disabled={loading}
              className="h-11"
            />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="password" className="text-sm font-medium">
                Password
              </Label>
              <Link
                href="/forgot-password"
                className="text-sm text-primary hover:underline font-medium"
              >
                Forgot password?
              </Link>
            </div>
            <Input
              id="password"
              name="password"
              type="password"
              placeholder="Enter your password"
              required
              disabled={loading}
              className="h-11"
            />
          </div>
          <Button type="submit" className="w-full h-11 text-base font-semibold" disabled={loading}>
            {loading ? "Signing in..." : "Sign In"}
          </Button>
        </form>
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-card px-2 text-muted-foreground">New to the system?</span>
          </div>
        </div>
        <div className="text-center">
          <p className="text-sm text-muted-foreground">
            Don't have an account?{" "}
            <Link href="/register-organization" className="text-primary hover:underline font-semibold">
              Register your organization
            </Link>
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
