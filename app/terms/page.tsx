"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowLeft, FileText, AlertTriangle, Shield, Scale } from "lucide-react"
import { PublicNav } from "@/components/public-nav"
import { PublicFooter } from "@/components/public-footer"
import { motion } from "framer-motion"

const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5 },
}

export default function TermsPage() {
  const currentYear = new Date().getFullYear()

  return (
    <div className="min-h-screen bg-background">
      <PublicNav />

      {/* Hero Section */}
      <section className="relative py-12 lg:py-20 border-b bg-muted/30 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent" />

        <div className="container mx-auto px-4 lg:px-8 relative z-10">
          <motion.div className="max-w-4xl mx-auto space-y-6" initial="initial" animate="animate">
            <motion.div variants={fadeInUp}>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/">
                  <ArrowLeft className="mr-2 h-4 w-4" /> Back to Home
                </Link>
              </Button>
            </motion.div>

            <motion.h1
              variants={fadeInUp}
              className="text-4xl lg:text-6xl font-bold tracking-tight bg-gradient-to-br from-foreground via-foreground to-foreground/70 bg-clip-text text-transparent"
            >
              Terms of Service
            </motion.h1>

            <motion.p
              variants={fadeInUp}
              className="text-xl lg:text-2xl text-muted-foreground text-balance max-w-2xl leading-relaxed"
            >
              Please read these terms carefully before using ChurchMGT.
            </motion.p>

            <motion.p variants={fadeInUp} className="text-sm text-muted-foreground">
              Last updated: {new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
            </motion.p>
          </motion.div>
        </div>
      </section>

      {/* Content */}
      <section className="py-20 lg:py-32">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="max-w-4xl mx-auto space-y-12">
            {/* Agreement */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <Scale className="h-6 w-6 text-primary" />
                  <CardTitle className="text-2xl">1. Agreement to Terms</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 text-muted-foreground leading-relaxed">
                <p>
                  By accessing or using ChurchMGT, a product of Nuestman ("the Service"), you agree to be bound by
                  these Terms of Service. If you disagree with any part of these terms, you may not access the Service.
                </p>
                <p>
                  These Terms apply to all users of the Service, including churches, administrators, finance managers,
                  treasurers, and members.
                </p>
              </CardContent>
            </Card>

            {/* Description of Service */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <FileText className="h-6 w-6 text-primary" />
                  <CardTitle className="text-2xl">2. Description of Service</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 text-muted-foreground leading-relaxed">
                <p>
                  ChurchMGT is a comprehensive church management system that provides tools for financial management,
                  member management, event scheduling, and administrative operations. The Service is designed
                  specifically for churches and religious organizations.
                </p>
                <p>
                  We reserve the right to modify, suspend, or discontinue any part of the Service at any time with or
                  without notice.
                </p>
              </CardContent>
            </Card>

            {/* User Accounts */}
            <Card>
              <CardHeader>
                <CardTitle className="text-2xl">3. User Accounts</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-muted-foreground leading-relaxed">
                <div>
                  <h4 className="font-semibold text-foreground mb-2">3.1 Account Creation</h4>
                  <p>
                    You are responsible for maintaining the confidentiality of your account credentials. You agree to
                    provide accurate, current, and complete information during registration.
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-foreground mb-2">3.2 Account Security</h4>
                  <p>
                    You are responsible for all activities that occur under your account. You must immediately notify
                    us of any unauthorized use of your account.
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-foreground mb-2">3.3 Role-Based Access</h4>
                  <p>
                    Access to features and data is determined by your assigned role (Admin, Finance Manager, Treasurer,
                    or Member). You agree to use only the features and data appropriate for your role.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Acceptable Use */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <Shield className="h-6 w-6 text-primary" />
                  <CardTitle className="text-2xl">4. Acceptable Use</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 text-muted-foreground leading-relaxed">
                <p>You agree not to:</p>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li>Use the Service for any illegal or unauthorized purpose</li>
                  <li>Violate any laws in your jurisdiction</li>
                  <li>Transmit any viruses, malware, or harmful code</li>
                  <li>Attempt to gain unauthorized access to the Service or related systems</li>
                  <li>Interfere with or disrupt the Service or servers</li>
                  <li>Use automated systems to access the Service without permission</li>
                  <li>Share your account credentials with unauthorized parties</li>
                  <li>Use the Service to store or process data in violation of applicable laws</li>
                </ul>
              </CardContent>
            </Card>

            {/* Financial Data */}
            <Card>
              <CardHeader>
                <CardTitle className="text-2xl">5. Financial Data and Records</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-muted-foreground leading-relaxed">
                <p>
                  You are solely responsible for the accuracy and completeness of all financial data entered into the
                  Service. We provide tools for financial management but do not provide accounting, tax, or legal
                  advice.
                </p>
                <p>
                  You agree to maintain appropriate backups of your data and to comply with all applicable financial
                  reporting and record-keeping requirements.
                </p>
                <p>
                  We are not responsible for errors in data entry, calculation errors, or decisions made based on
                  information in the Service.
                </p>
              </CardContent>
            </Card>

            {/* Intellectual Property */}
            <Card>
              <CardHeader>
                <CardTitle className="text-2xl">6. Intellectual Property</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-muted-foreground leading-relaxed">
                <p>
                  The Service and its original content, features, and functionality are owned by Nuestman and are
                  protected by international copyright, trademark, and other intellectual property laws.
                </p>
                <p>
                  You retain ownership of the data you enter into the Service. By using the Service, you grant us a
                  license to use, store, and process your data solely for the purpose of providing the Service.
                </p>
              </CardContent>
            </Card>

            {/* Payment and Billing */}
            <Card>
              <CardHeader>
                <CardTitle className="text-2xl">7. Payment and Billing</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-muted-foreground leading-relaxed">
                <p>
                  If the Service requires payment, you agree to pay all fees associated with your use of the Service.
                  Fees are non-refundable unless otherwise stated.
                </p>
                <p>
                  We reserve the right to change our pricing with reasonable notice. Continued use of the Service after
                  a price change constitutes acceptance of the new pricing.
                </p>
              </CardContent>
            </Card>

            {/* Termination */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <AlertTriangle className="h-6 w-6 text-primary" />
                  <CardTitle className="text-2xl">8. Termination</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 text-muted-foreground leading-relaxed">
                <p>
                  We may terminate or suspend your account immediately, without prior notice, for conduct that we
                  believe violates these Terms or is harmful to other users, us, or third parties.
                </p>
                <p>
                  You may terminate your account at any time. Upon termination, your right to use the Service will
                  cease immediately.
                </p>
                <p>
                  We reserve the right to delete your data after a reasonable period following account termination,
                  subject to legal and regulatory requirements.
                </p>
              </CardContent>
            </Card>

            {/* Disclaimer */}
            <Card>
              <CardHeader>
                <CardTitle className="text-2xl">9. Disclaimer of Warranties</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-muted-foreground leading-relaxed">
                <p>
                  THE SERVICE IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND, EITHER EXPRESS OR
                  IMPLIED, INCLUDING BUT NOT LIMITED TO IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR
                  PURPOSE, OR NON-INFRINGEMENT.
                </p>
                <p>
                  We do not warrant that the Service will be uninterrupted, secure, or error-free, or that defects will
                  be corrected.
                </p>
              </CardContent>
            </Card>

            {/* Limitation of Liability */}
            <Card>
              <CardHeader>
                <CardTitle className="text-2xl">10. Limitation of Liability</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-muted-foreground leading-relaxed">
                <p>
                  TO THE MAXIMUM EXTENT PERMITTED BY LAW, IN NO EVENT SHALL NUESTMAN, ITS AFFILIATES, OR THEIR
                  RESPECTIVE OFFICERS, DIRECTORS, EMPLOYEES, OR AGENTS BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL,
                  CONSEQUENTIAL, OR PUNITIVE DAMAGES, OR ANY LOSS OF PROFITS OR REVENUES, WHETHER INCURRED DIRECTLY OR
                  INDIRECTLY, OR ANY LOSS OF DATA, USE, GOODWILL, OR OTHER INTANGIBLE LOSSES.
                </p>
              </CardContent>
            </Card>

            {/* Changes to Terms */}
            <Card>
              <CardHeader>
                <CardTitle className="text-2xl">11. Changes to Terms</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-muted-foreground leading-relaxed">
                <p>
                  We reserve the right to modify these Terms at any time. We will notify users of material changes by
                  posting the updated Terms on this page and updating the "Last updated" date.
                </p>
                <p>
                  Your continued use of the Service after changes become effective constitutes acceptance of the
                  modified Terms.
                </p>
              </CardContent>
            </Card>

            {/* Governing Law */}
            <Card>
              <CardHeader>
                <CardTitle className="text-2xl">12. Governing Law</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-muted-foreground leading-relaxed">
                <p>
                  These Terms shall be governed by and construed in accordance with applicable laws, without regard to
                  conflict of law provisions.
                </p>
              </CardContent>
            </Card>

            {/* Contact */}
            <Card>
              <CardHeader>
                <CardTitle className="text-2xl">13. Contact Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-muted-foreground leading-relaxed">
                <p>If you have any questions about these Terms of Service, please contact us:</p>
                <div className="space-y-2">
                  <p>
                    <strong className="text-foreground">Company:</strong> Nuestman
                  </p>
                  <p>
                    <strong className="text-foreground">Website:</strong>{" "}
                    <a href="https://www.nuestman.com" className="text-primary hover:underline" target="_blank" rel="noopener noreferrer">
                      www.nuestman.com
                    </a>
                  </p>
                  <p>
                    <strong className="text-foreground">Product:</strong> ChurchMGT
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  )
}

