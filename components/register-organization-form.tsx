"use client"

import type React from "react"
import { useState } from "react"
import Link from "next/link"
import { createTenant, registerOrganizationAdmin } from "@/app/actions/auth"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { AuthLogo } from "@/components/auth-logo"
import { CheckCircle2, ArrowRight, ArrowLeft, Building2 } from "lucide-react"

export function RegisterOrganizationForm() {
  const [error, setError] = useState<string>("")
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)
  const [step, setStep] = useState<1 | 2>(1)
  const [tenantId, setTenantId] = useState<number | null>(null)
  const [churchName, setChurchName] = useState<string>("")

  async function handleStep1(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError("")
    setLoading(true)

    const formData = new FormData(e.currentTarget)
    const name = formData.get("church_name") as string

    if (!name || name.trim().length < 2) {
      setError("Organization name must be at least 2 characters")
      setLoading(false)
      return
    }

    const result = await createTenant(formData)

    if (result?.error) {
      setError(result.error)
      setLoading(false)
    } else if (result?.success && result.tenantId) {
      setTenantId(result.tenantId)
      setChurchName(name.trim())
      setStep(2)
      setLoading(false)
    } else {
      setError("Failed to create organization. Please try again.")
      setLoading(false)
    }
  }

  async function handleStep2(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError("")
    setLoading(true)

    const formData = new FormData(e.currentTarget)
    const password = formData.get("password") as string
    const confirmPassword = formData.get("confirmPassword") as string

    if (!tenantId) {
      setError("Organization information missing. Please start over.")
      setStep(1)
      setLoading(false)
      return
    }

    // Add tenant_id to form data
    formData.append("tenant_id", tenantId.toString())

    if (password !== confirmPassword) {
      setError("Passwords do not match")
      setLoading(false)
      return
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters long")
      setLoading(false)
      return
    }

    const result = await registerOrganizationAdmin(formData)

    if (result?.error) {
      setError(result.error)
      setLoading(false)
    } else if (result?.success) {
      // Redirect will be handled by the server action
      if (result.redirect) {
        window.location.href = result.redirect
      } else {
        setSuccess(true)
      }
    }
  }

  if (success) {
    return (
      <Card className="w-full max-w-md border-2 shadow-2xl bg-card/95 backdrop-blur-sm">
        <CardHeader className="space-y-6 text-center pb-8 pt-8">
          <AuthLogo />
          <div className="flex justify-center pt-2">
            <div className="h-16 w-16 rounded-full bg-green-100 dark:bg-green-900/20 flex items-center justify-center ring-4 ring-green-100 dark:ring-green-900/20">
              <CheckCircle2 className="h-8 w-8 text-green-600 dark:text-green-400" />
            </div>
          </div>
          <div className="space-y-2">
            <CardTitle className="text-2xl font-bold">Registration Successful!</CardTitle>
            <CardDescription className="text-sm">
              Your organization and admin account have been created successfully.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <Link href="/dashboard">
            <Button className="w-full h-11 text-base font-semibold">Go to Dashboard</Button>
          </Link>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="w-full max-w-md border-2 shadow-2xl bg-card/95 backdrop-blur-sm">
      <CardHeader className="space-y-6 text-center pb-8 pt-8">
        <AuthLogo />
        <div className="space-y-2 pt-2">
          <CardTitle className="text-2xl font-bold tracking-tight">
            {step === 1 ? "Create Organization" : "Create Admin Account"}
          </CardTitle>
          <CardDescription className="text-sm">
            {step === 1 
              ? "Set up your organization" 
              : `Create the administrator account for ${churchName}`}
          </CardDescription>
        </div>
        {/* Step indicator */}
        <div className="flex items-center justify-center gap-2 pt-2">
          <div className={`h-2 w-12 rounded-full ${step >= 1 ? "bg-primary" : "bg-muted"}`} />
          <div className={`h-2 w-12 rounded-full ${step >= 2 ? "bg-primary" : "bg-muted"}`} />
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {step === 1 ? (
          <form onSubmit={handleStep1} className="space-y-5">
            {error && (
              <Alert variant="destructive" className="animate-in fade-in-0">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <div className="space-y-2">
              <Label htmlFor="church_name" className="text-sm font-medium flex items-center gap-2">
                <Building2 className="h-4 w-4" />
                Organization Name
              </Label>
              <Input
                id="church_name"
                name="church_name"
                type="text"
                placeholder="My Organization"
                required
                disabled={loading}
                className="h-11"
                minLength={2}
              />
              <p className="text-xs text-muted-foreground">
                This will be the name of your organization
              </p>
            </div>
            <Button type="submit" className="w-full h-11 text-base font-semibold" disabled={loading}>
              {loading ? "Creating organization..." : (
                <>
                  Continue <ArrowRight className="ml-2 h-4 w-4" />
                </>
              )}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleStep2} className="space-y-5">
            {error && (
              <Alert variant="destructive" className="animate-in fade-in-0">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <div className="space-y-2">
              <Label htmlFor="full_name" className="text-sm font-medium">
                Full Name
              </Label>
              <Input
                id="full_name"
                name="full_name"
                type="text"
                placeholder="John Doe"
                required
                disabled={loading}
                className="h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm font-medium">
                Email Address
              </Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="admin@example.com"
                required
                disabled={loading}
                className="h-11"
              />
              <p className="text-xs text-muted-foreground">
                This will be your administrator account
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-sm font-medium">
                Password
              </Label>
              <Input
                id="password"
                name="password"
                type="password"
                placeholder="At least 8 characters"
                required
                disabled={loading}
                className="h-11"
                minLength={8}
              />
              <p className="text-xs text-muted-foreground">Must be at least 8 characters long</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword" className="text-sm font-medium">
                Confirm Password
              </Label>
              <Input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                placeholder="Re-enter your password"
                required
                disabled={loading}
                className="h-11"
                minLength={8}
              />
            </div>
            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                className="flex-1 h-11"
                disabled={loading}
                onClick={() => {
                  setStep(1)
                  setError("")
                }}
              >
                <ArrowLeft className="mr-2 h-4 w-4" /> Back
              </Button>
              <Button type="submit" className="flex-1 h-11 text-base font-semibold" disabled={loading}>
                {loading ? "Creating account..." : "Create Account"}
              </Button>
            </div>
          </form>
        )}
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-card px-2 text-muted-foreground">Already have an account?</span>
          </div>
        </div>
        <div className="text-center">
          <p className="text-sm text-muted-foreground">
            Already registered?{" "}
            <Link href="/login" className="text-primary hover:underline font-semibold">
              Sign in here
            </Link>
          </p>
          <p className="text-sm text-muted-foreground mt-2">
            Need help?{" "}
            <Link href="/docs" className="text-primary hover:underline font-semibold">
              View documentation
            </Link>
          </p>
        </div>
      </CardContent>
    </Card>
  )
}

