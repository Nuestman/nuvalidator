"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { verifyEmail, resendVerificationEmail } from "@/app/actions/auth"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Mail, CheckCircle2, XCircle, Loader2 } from "lucide-react"
import Link from "next/link"

interface VerifyEmailFormProps {
  token?: string
  userEmail: string
}

export function VerifyEmailForm({ token, userEmail }: VerifyEmailFormProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [status, setStatus] = useState<"idle" | "verifying" | "success" | "error" | "expired">("idle")
  const [error, setError] = useState("")
  const [resending, setResending] = useState(false)
  const [resendSuccess, setResendSuccess] = useState(false)

  useEffect(() => {
    // If token is provided in URL, automatically verify
    if (token) {
      handleVerify(token)
    }
  }, [token])

  async function handleVerify(verificationToken: string) {
    setStatus("verifying")
    setError("")

    const result = await verifyEmail(verificationToken)

    if (result.success) {
      setStatus("success")
      // Don't redirect - user needs admin approval first
    } else {
      setStatus(result.code === "TOKEN_EXPIRED" ? "expired" : "error")
      setError(result.error || "Verification failed")
    }
  }

  async function handleResend() {
    setResending(true)
    setResendSuccess(false)
    setError("")

    const result = await resendVerificationEmail()

    if (result.success) {
      setResendSuccess(true)
    } else {
      setError(result.error || "Failed to resend verification email")
    }

    setResending(false)
  }

  if (status === "success") {
    return (
      <Card>
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
            <CheckCircle2 className="h-8 w-8 text-green-600" />
          </div>
          <CardTitle>Email Verified!</CardTitle>
          <CardDescription className="space-y-2">
            <p>Your email has been successfully verified.</p>
            <p className="font-medium text-foreground">
              Your account is now pending administrator approval from your tenant.
            </p>
            <p>You will receive an email notification once your account is approved and you can access the system.</p>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <Button className="w-full" variant="outline" onClick={() => router.push("/login")}>
              Go to Login
            </Button>
            <p className="text-sm text-center text-muted-foreground">
              Contact your administrator if you need assistance.
            </p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blue-100">
          <Mail className="h-8 w-8 text-blue-600" />
        </div>
        <CardTitle>Verify Your Email</CardTitle>
        <CardDescription>
          Please verify your email address to continue. We sent a verification link to:
        </CardDescription>
        <p className="mt-2 font-medium text-foreground">{userEmail}</p>
      </CardHeader>
      <CardContent className="space-y-4">
        {status === "error" && (
          <div className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
            <div className="flex items-center gap-2">
              <XCircle className="h-4 w-4" />
              <span>{error}</span>
            </div>
          </div>
        )}

        {status === "expired" && (
          <div className="rounded-lg bg-yellow-500/10 p-3 text-sm text-yellow-700 dark:text-yellow-400">
            This verification link has expired. Please request a new one.
          </div>
        )}

        {resendSuccess && (
          <div className="rounded-lg bg-green-500/10 p-3 text-sm text-green-700 dark:text-green-400">
            Verification email sent! Please check your inbox.
          </div>
        )}

        {status === "verifying" && (
          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Verifying your email...</span>
          </div>
        )}

        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">
            Click the verification link in the email we sent to {userEmail}. The link will expire in 24 hours.
          </p>

          {token && status === "idle" && (
            <Button
              className="w-full"
              onClick={() => handleVerify(token)}
              disabled={status !== "idle"}
            >
              {status !== "idle" ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Verifying...
                </>
              ) : (
                "Verify Email"
              )}
            </Button>
          )}
        </div>

        <div className="pt-4 border-t">
          <div className="space-y-2 text-sm text-muted-foreground">
            <p>Didn't receive the email?</p>
            <Button
              variant="outline"
              className="w-full"
              onClick={handleResend}
              disabled={resending || resendSuccess}
            >
              {resending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Sending...
                </>
              ) : (
                "Resend Verification Email"
              )}
            </Button>
          </div>
        </div>

        <div className="pt-2 text-center">
          <Link href="/login" className="text-sm text-muted-foreground hover:text-foreground">
            Back to Login
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}

