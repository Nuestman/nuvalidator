"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  BarChart3,
  Users,
  Shield,
  TrendingUp,
  Calendar,
  FileText,
  PieChart,
  Lock,
  CheckCircle,
  ArrowRight,
  Zap,
  Heart,
  Megaphone,
  Settings,
  Eye,
  Clock,
  DollarSign,
  UserCheck,
  Building2,
} from "lucide-react"
import { PublicNav } from "@/components/public-nav"
import { PublicFooter } from "@/components/public-footer"
import { motion } from "framer-motion"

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

const featureCategories = {
  validation: {
    title: "Customer Validation",
    description: "Structured validation using The Mom Test methodology",
    icon: Users,
    features: [
      {
        icon: Users,
        title: "One-on-One Interviews",
        description:
          "Conduct structured customer interviews following The Mom Test framework. Track pain points, current solutions, and customer insights systematically.",
        benefits: ["Interview scripts", "Pain point tracking", "Solution discovery", "Quote capture"],
      },
      {
        icon: FileText,
        title: "Online Validation Forms",
        description:
          "Share public validation forms with prospects. Collect structured feedback at scale with customizable questions and 'other' options.",
        benefits: ["Customizable forms", "Public sharing", "Structured data", "Bulk collection"],
      },
      {
        icon: BarChart3,
        title: "Validation Analytics",
        description:
          "Comprehensive analytics dashboard with charts, trends, and insights. Make data-driven product decisions with visual data representation.",
        benefits: ["Interactive charts", "Trend analysis", "Role distribution", "Commitment tracking"],
      },
      {
        icon: TrendingUp,
        title: "Validation Scoring",
        description:
          "Score each interview based on problem-solution fit, commitment level, and market opportunity. Track validation progress over time.",
        benefits: ["Scoring framework", "Progress tracking", "Fit assessment", "Market validation"],
      },
    ],
  },
  insights: {
    title: "Insights & Patterns",
    description: "Discover patterns and make informed decisions",
    icon: PieChart,
    features: [
      {
        icon: TrendingUp,
        title: "Pain Point Analysis",
        description:
          "Identify and prioritize customer pain points. See frequency, severity, and patterns across all interviews and form submissions.",
        benefits: ["Frequency tracking", "Severity analysis", "Pattern detection", "Priority ranking"],
      },
      {
        icon: CheckCircle,
        title: "Current Solutions",
        description:
          "Discover what customers are using today. Understand the competitive landscape and identify market gaps and opportunities.",
        benefits: ["Solution tracking", "Competitive analysis", "Market gaps", "Opportunity identification"],
      },
      {
        icon: FileText,
        title: "Customer Quotes",
        description:
          "Capture and organize powerful customer quotes. Use them for marketing, product decisions, investor pitches, and team alignment.",
        benefits: ["Quote management", "Tagging system", "Search & filter", "Export capabilities"],
      },
      {
        icon: BarChart3,
        title: "Trend Analysis",
        description:
          "Track validation trends over time. See monthly patterns, response rates, and validation progress across all your products.",
        benefits: ["Monthly trends", "Response tracking", "Progress visualization", "Historical data"],
      },
    ],
  },
  management: {
    title: "Product Management",
    description: "Manage multiple products and track validation progress",
    icon: Settings,
    features: [
      {
        icon: Settings,
        title: "Multi-Product Support",
        description:
          "Validate multiple products in one platform. Each product has its own validation data, analytics, and insights. Perfect for product teams and agencies.",
        benefits: ["Product isolation", "Separate analytics", "Independent settings", "Scalable structure"],
      },
      {
        icon: Users,
        title: "Early Launch List",
        description:
          "Build and manage your early launch list. Track interest, commitment levels, set launch dates, and send bulk launch announcements.",
        benefits: ["Interest tracking", "Commitment levels", "Launch countdown", "Bulk emails"],
      },
      {
        icon: Clock,
        title: "Follow-up Tracking",
        description:
          "Schedule and track follow-ups with prospects. Never lose track of important conversations and maintain consistent engagement.",
        benefits: ["Follow-up scheduling", "Status tracking", "Reminder system", "History logs"],
      },
      {
        icon: Eye,
        title: "Status Management",
        description:
          "Track validation status for each interview and form submission. Filter and organize by status to prioritize your efforts.",
        benefits: ["Status tracking", "Filtering options", "Priority management", "Progress visibility"],
      },
    ],
  },
  security: {
    title: "Security & Privacy",
    description: "Enterprise-grade security for your validation data",
    icon: Shield,
    features: [
      {
        icon: Shield,
        title: "Role-Based Access",
        description:
          "Control access with granular permissions. Assign roles (System Admin, Product Owner, Validator) with appropriate access levels.",
        benefits: ["Granular permissions", "Role templates", "Custom roles", "Access logs"],
      },
      {
        icon: Lock,
        title: "Data Security",
        description:
          "Your validation data is protected with bank-level encryption, regular backups, and secure infrastructure.",
        benefits: ["End-to-end encryption", "Regular backups", "Secure hosting", "Privacy compliance"],
      },
      {
        icon: Eye,
        title: "Audit Trail",
        description:
          "Complete audit logs for every action in the system. Track who did what, when, and why for full transparency.",
        benefits: ["Complete history", "User tracking", "Action logs", "Export capabilities"],
      },
      {
        icon: FileText,
        title: "Data Export",
        description:
          "Export all your validation data including interviews, submissions, analytics, and insights. Export to Excel, CSV, or PDF formats.",
        benefits: ["Multiple formats", "Bulk export", "Custom reports", "Data portability"],
      },
    ],
  },
}

export default function FeaturesPage() {
  return (
    <div className="min-h-screen bg-background">
      <PublicNav />

      {/* Hero Section */}
      <section className="relative py-20 lg:py-32 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent" />
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />

        <div className="container mx-auto px-4 lg:px-8 relative z-10">
          <motion.div
            className="max-w-4xl mx-auto text-center space-y-6"
            initial="initial"
            animate="animate"
            variants={staggerContainer}
          >
            <motion.div variants={fadeInUp} className="inline-block">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium backdrop-blur-sm">
                <Zap className="h-4 w-4" />
                Powerful Features
              </div>
            </motion.div>

            <motion.h1
              variants={fadeInUp}
              className="text-4xl lg:text-6xl font-bold tracking-tight text-balance bg-gradient-to-br from-foreground via-foreground to-foreground/70 bg-clip-text text-transparent"
            >
              Everything You Need to
              <br />
              <span className="bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
                Validate Your Product
              </span>
            </motion.h1>

            <motion.p
              variants={fadeInUp}
              className="text-xl lg:text-2xl text-muted-foreground text-balance max-w-2xl mx-auto leading-relaxed"
            >
              Comprehensive validation tools designed for product discovery. From interviews to analytics, insights to
              launch lists—we've got you covered.
            </motion.p>

            <motion.div variants={fadeInUp} className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
              <Button size="lg" asChild className="text-base px-8 py-6 shadow-lg shadow-primary/20">
                <Link href="/register-organization">
                  Get Started <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild className="text-base px-8 py-6">
                <Link href="/docs">View Documentation</Link>
              </Button>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Feature Categories */}
      <section className="py-20 lg:py-32">
        <div className="container mx-auto px-4 lg:px-8">
          <motion.div
            className="max-w-7xl mx-auto"
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, margin: "-100px" }}
            variants={staggerContainer}
          >
            <Tabs defaultValue="financial" className="w-full">
              <div className="flex justify-center mb-12">
                <TabsList className="grid w-full max-w-3xl grid-cols-2 lg:grid-cols-4 h-auto p-1 bg-muted/50">
                  {Object.entries(featureCategories).map(([key, category]) => (
                    <TabsTrigger
                      key={key}
                      value={key}
                      className="data-[state=active]:bg-background data-[state=active]:shadow-sm py-3 px-4"
                    >
                      <div className="flex flex-col items-center gap-2">
                        <category.icon className="h-5 w-5" />
                        <span className="text-xs lg:text-sm font-medium">{category.title}</span>
                      </div>
                    </TabsTrigger>
                  ))}
                </TabsList>
              </div>

              {Object.entries(featureCategories).map(([key, category]) => (
                <TabsContent key={key} value={key} className="mt-8">
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className="space-y-12"
                  >
                    <div className="text-center space-y-4">
                      <div className="inline-flex items-center justify-center h-16 w-16 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/10 mb-4">
                        <category.icon className="h-8 w-8 text-primary" />
                      </div>
                      <h2 className="text-3xl lg:text-4xl font-bold">{category.title}</h2>
                      <p className="text-lg text-muted-foreground max-w-2xl mx-auto">{category.description}</p>
                    </div>

                    <div className="grid md:grid-cols-2 gap-6 lg:gap-8">
                      {category.features.map((feature, index) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3, delay: index * 0.1 }}
                        >
                          <Card className="h-full hover:shadow-lg transition-all duration-300 border-2 hover:border-primary/20 group">
                            <CardHeader>
                              <div className="flex items-start gap-4">
                                <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                                  <feature.icon className="h-6 w-6 text-primary" />
                                </div>
                                <div className="flex-1">
                                  <CardTitle className="text-xl mb-2">{feature.title}</CardTitle>
                                  <CardDescription className="text-base leading-relaxed mb-4">
                                    {feature.description}
                                  </CardDescription>
                                </div>
                              </div>
                            </CardHeader>
                            <CardContent>
                              <div className="space-y-2">
                                <p className="text-sm font-semibold text-foreground mb-2">Key Benefits:</p>
                                <ul className="space-y-2">
                                  {feature.benefits.map((benefit, i) => (
                                    <li key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                                      <CheckCircle className="h-4 w-4 text-primary flex-shrink-0" />
                                      <span>{benefit}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            </CardContent>
                          </Card>
                        </motion.div>
                      ))}
                    </div>
                  </motion.div>
                </TabsContent>
              ))}
            </Tabs>
          </motion.div>
        </div>
      </section>

      {/* Additional Features Grid */}
      <section className="py-20 lg:py-32 bg-muted/30">
        <div className="container mx-auto px-4 lg:px-8">
          <motion.div
            className="max-w-6xl mx-auto"
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, margin: "-100px" }}
            variants={staggerContainer}
          >
            <motion.div className="text-center space-y-4 mb-16" variants={fadeInUp}>
              <h2 className="text-3xl lg:text-4xl font-bold">Even More Features</h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                Additional tools and capabilities to help you validate products effectively
              </p>
            </motion.div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                {
                  icon: Settings,
                  title: "Product Configuration",
                  description: "Configure validation settings for each product including roles, organization types, and form questions.",
                },
                {
                  icon: FileText,
                  title: "Interview Scripts",
                  description: "Ready-to-use interview scripts following The Mom Test methodology, customizable for your product.",
                },
                {
                  icon: BarChart3,
                  title: "Advanced Analytics",
                  description: "Deep insights into your validation data with customizable dashboards and visualizations.",
                },
                {
                  icon: Clock,
                  title: "Follow-up Automation",
                  description: "Schedule and automate follow-ups with prospects to maintain consistent engagement.",
                },
                {
                  icon: Eye,
                  title: "Real-Time Updates",
                  description: "Stay informed with instant updates when new interviews or form submissions are received.",
                },
                {
                  icon: CheckCircle,
                  title: "Mobile Responsive",
                  description: "Access NuValidator from any device, anywhere, anytime. Validate on the go.",
                },
              ].map((feature, index) => (
                <motion.div key={index} variants={fadeInUp}>
                  <Card className="h-full hover:shadow-lg transition-all duration-300 border-2 hover:border-primary/20 group">
                    <CardHeader>
                      <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                        <feature.icon className="h-6 w-6 text-primary" />
                      </div>
                      <CardTitle className="text-xl">{feature.title}</CardTitle>
                      <CardDescription className="text-base leading-relaxed">{feature.description}</CardDescription>
                    </CardHeader>
                  </Card>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 lg:py-32 bg-gradient-to-br from-primary/10 via-primary/5 to-transparent">
        <div className="container mx-auto px-4 lg:px-8">
          <motion.div
            className="max-w-4xl mx-auto"
            initial="initial"
            whileInView="animate"
            viewport={{ once: true }}
            variants={staggerContainer}
          >
            <Card className="bg-gradient-to-br from-primary to-primary/90 text-primary-foreground border-0 shadow-2xl shadow-primary/20">
              <CardContent className="p-12 lg:p-16 text-center space-y-6">
                <motion.h2 variants={fadeInUp} className="text-3xl lg:text-5xl font-bold text-balance">
                  Ready to Experience These Features?
                </motion.h2>
                <motion.p
                  variants={fadeInUp}
                  className="text-lg lg:text-xl text-primary-foreground/90 max-w-2xl mx-auto leading-relaxed"
                >
                  Start validating your product today and see how NuValidator can transform your product discovery process.
                </motion.p>
                <motion.div variants={fadeInUp} className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
                  <Button size="lg" variant="secondary" asChild className="text-base px-8 py-6">
                    <Link href="/login">
                      Start Free Trial <ArrowRight className="ml-2 h-5 w-5" />
                    </Link>
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    asChild
                    className="text-base px-8 py-6 bg-transparent border-2 border-primary-foreground/20 text-primary-foreground hover:bg-primary-foreground/10"
                  >
                    <Link href="/docs">View Documentation</Link>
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

