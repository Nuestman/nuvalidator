"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Copy, Check, ExternalLink, QrCode } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface ShareableLinkCardProps {
  formUrl: string
}

export function ShareableLinkCard({ formUrl }: ShareableLinkCardProps) {
  const [copied, setCopied] = useState(false)

  async function copyToClipboard() {
    try {
      await navigator.clipboard.writeText(formUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      // Fallback for older browsers
      const input = document.createElement('input')
      input.value = formUrl
      document.body.appendChild(input)
      input.select()
      document.execCommand('copy')
      document.body.removeChild(input)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Shareable Form Link</CardTitle>
        <CardDescription>
          Copy this link to share with pastors, administrators, and treasurers
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label>Form URL</Label>
          <div className="flex gap-2">
            <Input
              readOnly
              value={formUrl}
              className="font-mono text-sm"
            />
            <Button
              variant="outline"
              size="icon"
              onClick={copyToClipboard}
              title="Copy to clipboard"
            >
              {copied ? (
                <Check className="h-4 w-4 text-green-600" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </Button>
            <Button
              variant="outline"
              size="icon"
              asChild
            >
              <a href={formUrl} target="_blank" rel="noopener noreferrer" title="Open form in new tab">
                <ExternalLink className="h-4 w-4" />
              </a>
            </Button>
          </div>
        </div>

        {copied && (
          <Alert>
            <AlertDescription>
              Link copied to clipboard!
            </AlertDescription>
          </Alert>
        )}

        <div className="pt-4 border-t">
          <p className="text-sm text-muted-foreground mb-2">
            <strong>Quick Share Options:</strong>
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                window.open(`mailto:?subject=${encodeURIComponent("Church Management Research")}&body=${encodeURIComponent(`Hi,\n\nI'd love to get your input on church management challenges. Could you fill out this brief survey?\n\n${formUrl}\n\nThank you!`)}`, '_blank')
              }}
            >
              Email
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(formUrl)}`, '_blank')
              }}
            >
              LinkedIn
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent("I'm researching church management challenges. If you're a pastor, administrator, or treasurer, I'd love your input!")}&url=${encodeURIComponent(formUrl)}`, '_blank')
              }}
            >
              Twitter/X
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(formUrl)}`, '_blank')
              }}
            >
              Facebook
            </Button>
          </div>
        </div>

        <div className="pt-4 border-t">
          <p className="text-sm text-muted-foreground">
            <strong>Tip:</strong> You can also create a QR code for this link using any QR code generator. 
            This makes it easy to share at conferences or in-person meetings.
          </p>
        </div>
      </CardContent>
    </Card>
  )
}

