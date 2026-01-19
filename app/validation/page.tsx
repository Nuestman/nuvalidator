import { OnlineInterviewForm } from "@/components/validation/online-interview-form"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { ArrowRight, ClipboardCheck } from "lucide-react"

export const dynamic = 'force-dynamic'
export const metadata = {
  title: "Product Validation - NuValidator",
  description: "Help us understand your needs and challenges. Share your experience in this 10-15 minute survey.",
}

export default function ValidationFormLandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-6">
              <ClipboardCheck className="h-8 w-8 text-primary" />
            </div>
            <h1 className="text-4xl font-bold mb-4">Product Validation</h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              We're researching customer needs and challenges to build better products. 
              Your insights will help us create solutions that truly matter.
            </p>
          </div>

          {/* Info Cards */}
          <div className="grid gap-6 md:grid-cols-3 mb-12">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Quick & Easy</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Takes about 10-15 minutes to complete
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Completely Anonymous</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Your responses are confidential and used for research only
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Help Your Community</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Your feedback helps us build better products for everyone
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Form */}
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Share Your Experience</CardTitle>
              <CardDescription>
                Tell us about your needs, challenges, and current solutions
              </CardDescription>
            </CardHeader>
            <CardContent>
              <OnlineInterviewForm />
            </CardContent>
          </Card>

          {/* Footer */}
          <div className="text-center mt-12 text-sm text-muted-foreground">
            <p>
              Questions? Contact us at{" "}
              <a href="mailto:research@nuestman.com" className="text-primary hover:underline">
                research@nuestman.com
              </a>
            </p>
            <p className="mt-2">
              Powered by{" "}
              <Link href="/" className="text-primary hover:underline font-medium">
                NuValidator
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

