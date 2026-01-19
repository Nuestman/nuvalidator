"use client"

import type React from "react"
import { useState } from "react"
import Link from "next/link"
import { register } from "@/app/actions/auth"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { AuthLogo } from "@/components/auth-logo"
import { CheckCircle2 } from "lucide-react"

export function RegisterForm() {
  const [error, setError] = useState<string>("")
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError("")
    setLoading(true)

    const formData = new FormData(e.currentTarget)
    const password = formData.get("password") as string
    const confirmPassword = formData.get("confirmPassword") as string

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

    const result = await register(formData)

    if (result?.error) {
      setError(result.error)
      setLoading(false)
    } else {
      // Registration successful (no error means success)
      setSuccess(true)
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
            <CardTitle className="text-2xl font-bold">Registration Request Submitted</CardTitle>
            <CardDescription className="text-sm">
              Please contact your organization administrator to activate your account, or{" "}
              <Link href="/register-organization" className="text-primary hover:underline font-semibold">
                register a new organization
              </Link>{" "}
              instead.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <Link href="/login">
            <Button className="w-full h-11 text-base font-semibold">Go to Login</Button>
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
          <CardTitle className="text-2xl font-bold tracking-tight">Create Account</CardTitle>
          <CardDescription className="text-sm">
            Join your organization on NuValidator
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
              placeholder="you@example.com"
              required
              disabled={loading}
              className="h-11"
            />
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
          <Button type="submit" className="w-full h-11 text-base font-semibold" disabled={loading}>
            {loading ? "Creating account..." : "Create Account"}
          </Button>
        </form>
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
            Want to create a new organization?{" "}
            <Link href="/register-organization" className="text-primary hover:underline font-semibold">
              Register organization
            </Link>
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
