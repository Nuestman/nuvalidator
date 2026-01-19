"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Copy, ExternalLink } from "lucide-react"
import { ShareableLinkCard } from "@/components/validation/shareable-link-card"

export default function ShareValidationFormPage() {
  const [formUrl, setFormUrl] = useState("")

  useEffect(() => {
    // Get the base URL
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || window.location.origin
    setFormUrl(`${baseUrl}/validation`)
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Share Validation Form</h1>
        <p className="text-muted-foreground mt-1">
          Get a shareable link to send to pastors, administrators, and treasurers
        </p>
      </div>

      <ShareableLinkCard formUrl={formUrl} />

      <Card>
        <CardHeader>
          <CardTitle>Email Template</CardTitle>
          <CardDescription>
            Copy this email template to reach out to churches
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Subject Line</Label>
            <Input
              readOnly
              value="Research on Church Management Challenges - 10 Minutes"
              className="font-mono text-sm"
            />
          </div>

          <div className="space-y-2">
            <Label>Email Body</Label>
            <textarea
              readOnly
              value={formUrl ? `Hi [Name],

I hope this message finds you well. My name is [Your Name], and I'm a software developer researching how churches manage their operations, finances, and member relationships.

I'm not selling anything - I'm genuinely trying to understand the real challenges churches face so I can build better solutions. I'd love to learn from your experience.

Would you be open to sharing your experience through a brief 10-15 minute survey?

${formUrl}

Your insights would be incredibly valuable. Thank you for considering this.

Best regards,
[Your Name]` : "Loading..."}
              className="w-full min-h-[300px] p-3 border rounded-md font-mono text-sm bg-muted/50"
            />
          </div>

          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => {
                const textarea = document.querySelector('textarea')
                if (textarea) {
                  textarea.select()
                  document.execCommand('copy')
                }
              }}
              disabled={!formUrl}
            >
              <Copy className="h-4 w-4 mr-2" />
              Copy Email Template
            </Button>
            <Button 
              variant="outline" 
              onClick={() => {
                if (!formUrl) return
                window.location.href = `mailto:?subject=${encodeURIComponent("Research on Church Management Challenges - 10 Minutes")}&body=${encodeURIComponent(`Hi [Name],

I hope this message finds you well. My name is [Your Name], and I'm a software developer researching how churches manage their operations, finances, and member relationships.

I'm not selling anything - I'm genuinely trying to understand the real challenges churches face so I can build better solutions. I'd love to learn from your experience.

Would you be open to sharing your experience through a brief 10-15 minute survey?

${formUrl}

Your insights would be incredibly valuable. Thank you for considering this.

Best regards,
[Your Name]`)}`
              }}
              disabled={!formUrl}
            >
              <ExternalLink className="h-4 w-4 mr-2" />
              Open in Email Client
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Social Media Template</CardTitle>
          <CardDescription>
            Share on LinkedIn, Twitter, or Facebook
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Post Text</Label>
            <textarea
              readOnly
              value={formUrl ? `I'm researching how churches manage their operations, finances, and member relationships. If you're a pastor, church administrator, or treasurer, I'd love to learn from your experience!

This 10-15 minute survey helps me understand real challenges churches face so I can build better solutions.

${formUrl}

#ChurchManagement #ChurchTech #SaaS` : "Loading..."}
              className="w-full min-h-[150px] p-3 border rounded-md font-mono text-sm bg-muted/50"
            />
          </div>

          <Button
            variant="outline"
            onClick={() => {
              const textarea = document.querySelectorAll('textarea')[1]
              if (textarea) {
                textarea.select()
                document.execCommand('copy')
              }
            }}
            disabled={!formUrl}
          >
            <Copy className="h-4 w-4 mr-2" />
            Copy Social Media Post
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

