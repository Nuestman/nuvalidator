"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ArrowLeft,
  Book,
  FileText,
  HelpCircle,
  Lightbulb,
  BarChart3,
  Users,
  Shield,
  Calendar,
  Settings,
  CheckCircle,
  ArrowRight,
  Search,
  Play,
} from "lucide-react"
import { PublicNav } from "@/components/public-nav"
import { PublicFooter } from "@/components/public-footer"
import { motion } from "framer-motion"
import { Input } from "@/components/ui/input"

const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5 },
}

const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.1,
    },
  },
}

const gettingStartedSteps = [
  {
    number: "1",
    title: "Create Your Account",
    description: "Sign up and configure your church profile with basic information and preferences.",
    icon: Shield,
  },
  {
    number: "2",
    title: "Set Up Users & Roles",
    description:
      "Add team members and assign appropriate roles (Admin, Finance Manager, Treasurer, Member).",
    icon: Users,
  },
  {
    number: "3",
    title: "Configure Categories",
    description: "Set up income and expense categories that match your church's financial structure.",
    icon: Settings,
  },
  {
    number: "4",
    title: "Start Tracking",
    description: "Begin recording income and expenses, managing members, and scheduling events.",
    icon: CheckCircle,
  },
]

const featureDocs = [
  {
    icon: BarChart3,
    title: "Financial Management",
    description: "Learn how to track income, manage expenses, and generate financial reports.",
    topics: ["Recording transactions", "Approval workflows", "Budget tracking", "Financial reports"],
  },
  {
    icon: Users,
    title: "Member Management",
    description: "Manage member profiles, track engagement, and maintain contact information.",
    topics: ["Adding members", "Profile management", "Member directory", "Communication tools"],
  },
  {
    icon: Shield,
    title: "User Roles & Permissions",
    description: "Understand role-based access control and permission levels.",
    topics: ["Admin privileges", "Finance Manager role", "Treasurer access", "Member permissions"],
  },
  {
    icon: Calendar,
    title: "Events & Attendance",
    description: "Schedule events, track attendance, and manage church activities.",
    topics: ["Creating events", "Attendance tracking", "Event management", "Calendar integration"],
  },
  {
    icon: FileText,
    title: "Reports & Analytics",
    description: "Generate comprehensive reports and analyze church data.",
    topics: ["Financial dashboards", "Custom reports", "Data visualization", "Export options"],
  },
  {
    icon: Shield,
    title: "Audit & Compliance",
    description: "Maintain transparency with complete audit trails and compliance tools.",
    topics: ["Audit logs", "Activity tracking", "Compliance reports", "Data security"],
  },
]

const quickLinks = [
  { title: "Getting Started Guide", href: "#getting-started", icon: Play },
  { title: "Financial Management", href: "#financial", icon: BarChart3 },
  { title: "Member Management", href: "#members", icon: Users },
  { title: "User Roles", href: "#roles", icon: Shield },
  { title: "Events & Calendar", href: "#events", icon: Calendar },
  { title: "Reports", href: "#reports", icon: FileText },
]

export default function DocsPage() {
  return (
    <div className="min-h-screen bg-background">
      <PublicNav />

      {/* Hero Section */}
      <section className="relative py-12 lg:py-20 border-b bg-muted/30 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent" />

        <div className="container mx-auto px-4 lg:px-8 relative z-10">
          <motion.div
            className="max-w-4xl mx-auto space-y-6"
            initial="initial"
            animate="animate"
            variants={staggerContainer}
          >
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
              Documentation
            </motion.h1>

            <motion.p
              variants={fadeInUp}
              className="text-xl lg:text-2xl text-muted-foreground text-balance max-w-2xl leading-relaxed"
            >
              Everything you need to know to get the most out of ChurchMGT
            </motion.p>

            {/* Search Bar */}
            <motion.div variants={fadeInUp} className="pt-4">
              <div className="relative max-w-2xl">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Search documentation..."
                  className="pl-10 h-12 text-base bg-background/50 backdrop-blur-sm border-2"
                />
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Quick Links */}
      <section className="py-8 border-b bg-background/50 backdrop-blur-sm sticky top-16 z-40">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="flex flex-wrap items-center gap-2 lg:gap-4">
            {quickLinks.map((link, index) => (
              <Button key={index} variant="ghost" size="sm" asChild>
                <Link href={link.href} className="flex items-center gap-2">
                  <link.icon className="h-4 w-4" />
                  {link.title}
                </Link>
              </Button>
            ))}
          </div>
        </div>
      </section>

      {/* Getting Started */}
      <section id="getting-started" className="py-20 lg:py-32">
        <div className="container mx-auto px-4 lg:px-8">
          <motion.div
            className="max-w-6xl mx-auto space-y-12"
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, margin: "-100px" }}
            variants={staggerContainer}
          >
            <motion.div variants={fadeInUp}>
              <h2 className="text-3xl lg:text-4xl font-bold mb-4">Getting Started</h2>
              <p className="text-muted-foreground text-lg">
                Follow these steps to set up your church management system
              </p>
            </motion.div>

            <div className="grid md:grid-cols-2 gap-6 lg:gap-8">
              {gettingStartedSteps.map((step, index) => (
                <motion.div key={index} variants={fadeInUp}>
                  <Card className="h-full hover:shadow-lg transition-all duration-300 border-2 hover:border-primary/20 group">
                    <CardHeader>
                      <div className="flex items-start gap-4">
                        <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-primary to-primary/80 text-primary-foreground flex items-center justify-center text-xl font-bold flex-shrink-0 shadow-lg shadow-primary/20 group-hover:scale-110 transition-transform">
                          {step.number}
                        </div>
                        <div className="flex-1">
                          <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center mb-3">
                            <step.icon className="h-5 w-5 text-primary" />
                          </div>
                          <CardTitle className="text-xl mb-2">{step.title}</CardTitle>
                          <CardDescription className="text-base leading-relaxed">{step.description}</CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                  </Card>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Feature Documentation */}
      <section id="features" className="py-20 lg:py-32 bg-muted/30">
        <div className="container mx-auto px-4 lg:px-8">
          <motion.div
            className="max-w-6xl mx-auto space-y-12"
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, margin: "-100px" }}
            variants={staggerContainer}
          >
            <motion.div variants={fadeInUp}>
              <h2 className="text-3xl lg:text-4xl font-bold mb-4">Feature Documentation</h2>
              <p className="text-muted-foreground text-lg">
                Comprehensive guides for all ChurchMGT features and capabilities
              </p>
            </motion.div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
              {featureDocs.map((doc, index) => (
                <motion.div key={index} variants={fadeInUp}>
                  <Card className="h-full hover:shadow-lg transition-all duration-300 border-2 hover:border-primary/20 group">
                    <CardHeader>
                      <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                        <doc.icon className="h-6 w-6 text-primary" />
                      </div>
                      <CardTitle className="text-xl mb-2">{doc.title}</CardTitle>
                      <CardDescription className="text-base leading-relaxed mb-4">{doc.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-2">
                        {doc.topics.map((topic, i) => (
                          <li key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                            <CheckCircle className="h-4 w-4 text-primary flex-shrink-0" />
                            <span>{topic}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Help & Support */}
      <section className="py-20 lg:py-32">
        <div className="container mx-auto px-4 lg:px-8">
          <motion.div
            className="max-w-4xl mx-auto"
            initial="initial"
            whileInView="animate"
            viewport={{ once: true }}
            variants={staggerContainer}
          >
            <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-2">
              <CardContent className="p-12 lg:p-16 text-center space-y-6">
                <motion.div variants={fadeInUp} className="inline-flex items-center justify-center h-16 w-16 rounded-2xl bg-primary/20 mb-4">
                  <HelpCircle className="h-8 w-8 text-primary" />
                </motion.div>
                <motion.h2 variants={fadeInUp} className="text-3xl lg:text-4xl font-bold">
                  Need More Help?
                </motion.h2>
                <motion.p
                  variants={fadeInUp}
                  className="text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed"
                >
                  Our team is here to support you on your journey to better church management. Reach out anytime.
                </motion.p>
                <motion.div variants={fadeInUp} className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
                  <Button size="lg" asChild className="text-base px-8 py-6">
                    <Link href="/login">
                      Contact Support <ArrowRight className="ml-2 h-5 w-5" />
                    </Link>
                  </Button>
                  <Button size="lg" variant="outline" asChild className="text-base px-8 py-6">
                    <Link href="/about">Learn More About Us</Link>
                  </Button>
                </motion.div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </section>

      <PublicFooter />
    </div>
  )
}
