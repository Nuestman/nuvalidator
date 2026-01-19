"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { sendLaunchAnnouncements } from "@/app/actions/validation"
import { Loader2, Mail } from "lucide-react"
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
import { Alert, AlertDescription } from "@/components/ui/alert"

interface SendLaunchAnnouncementsButtonProps {
  productId: number
  recipientCount: number
  announcementSent: boolean
}

export function SendLaunchAnnouncementsButton({
  productId,
  recipientCount,
  announcementSent,
}: SendLaunchAnnouncementsButtonProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [result, setResult] = useState<{
    sent: number
    failed: number
    total: number
    errors?: string[]
  } | null>(null)

  async function handleSend() {
    setLoading(true)
    setError("")
    setResult(null)

    const response = await sendLaunchAnnouncements(productId)

    if (response.error) {
      setError(response.error)
      setLoading(false)
    } else if (response.success) {
      setResult({
        sent: response.sent || 0,
        failed: response.failed || 0,
        total: response.total || 0,
        errors: response.errors,
      })
      setLoading(false)
      router.refresh()
    }
  }

  if (announcementSent) {
    return (
      <div className="p-4 bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg">
        <p className="text-sm text-green-800 dark:text-green-200 font-medium">
          ✓ Launch announcement has been sent to {recipientCount} recipient{recipientCount !== 1 ? 's' : ''}
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {result && (
        <Alert variant={result.failed === 0 ? "default" : "destructive"}>
          <AlertDescription>
            {result.failed === 0 ? (
              <div>
                <p className="font-medium">✓ Successfully sent {result.sent} email{result.sent !== 1 ? 's' : ''}!</p>
              </div>
            ) : (
              <div>
                <p className="font-medium">
                  Sent {result.sent} of {result.total} emails. {result.failed} failed.
                </p>
                {result.errors && result.errors.length > 0 && (
                  <ul className="mt-2 list-disc list-inside text-sm">
                    {result.errors.slice(0, 5).map((err, idx) => (
                      <li key={idx}>{err}</li>
                    ))}
                    {result.errors.length > 5 && (
                      <li>... and {result.errors.length - 5} more errors</li>
                    )}
                  </ul>
                )}
              </div>
            )}
          </AlertDescription>
        </Alert>
      )}

      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="default" size="lg" disabled={loading || recipientCount === 0}>
            <Mail className="h-4 w-4 mr-2" />
            {loading ? "Sending..." : `Send Launch Announcement${recipientCount > 0 ? ` (${recipientCount} recipients)` : ''}`}
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Send Launch Announcements</AlertDialogTitle>
            <AlertDialogDescription>
              This will send launch announcement emails to all {recipientCount} organization{recipientCount !== 1 ? 's' : ''} in the early launch list.
              Make sure the launch date is set before sending.
              <br /><br />
              <strong>This action cannot be undone.</strong> Are you sure you want to proceed?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={loading}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleSend}
              disabled={loading || recipientCount === 0}
              className="bg-primary"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Mail className="mr-2 h-4 w-4" />
                  Send to {recipientCount} Recipient{recipientCount !== 1 ? 's' : ''}
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

