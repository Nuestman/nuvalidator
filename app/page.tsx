"use client"

import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import {
  ArrowRight,
  BarChart3,
  Shield,
  Users,
  CheckCircle,
  Clock,
  TrendingUp,
  Calendar,
  Heart,
  Zap,
  Lock,
  FileText,
  PieChart,
  Star,
  ChevronRight,
  DollarSign,
  Building2,
  Megaphone,
  Eye,
  HelpCircle,
  CreditCard,
  Sparkles,
  Settings,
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

const testimonials = [
  {
    name: "Alex Chen",
    role: "Product Founder",
    organization: "TechStart Inc.",
    content:
      "NuValidator helped us validate our SaaS product before building. The structured interviews and analytics saved us months of development time and thousands in wasted resources.",
    rating: 5,
    image: "/testimonials/alex-chen.jpg",
  },
  {
    name: "Sarah Johnson",
    role: "Startup Founder",
    organization: "Innovate Labs",
    content:
      "The customer validation framework is exactly what we needed. We now have data-driven insights to make informed product decisions instead of guessing.",
    rating: 5,
    image: "/testimonials/sarah-johnson.jpg",
  },
  {
    name: "David Martinez",
    role: "Product Manager",
    organization: "ScaleUp Solutions",
    content:
      "NuValidator's multi-product support is perfect for our team. We can validate multiple products in one platform with comprehensive analytics and insights.",
    rating: 5,
    image: "/testimonials/david-martinez.jpg",
  },
  {
    name: "Patricia Williams",
    role: "Entrepreneur",
    organization: "NextGen Products",
    content:
      "The early launch list feature and validation scoring helped us prioritize features and identify our most committed early adopters. Game changer!",
    rating: 5,
    image: "/testimonials/patricia-williams.jpg",
  },
]

const steps = [
  {
    number: "01",
    title: "Create Your Product",
    description: "Set up your product profile in NuValidator. Define your product name, description, and configure validation settings.",
    icon: Shield,
    image: "/screenshots/step-1-product.png",
  },
  {
    number: "02",
    title: "Start Validating",
    description: "Conduct one-on-one interviews or share your online validation form. Collect customer feedback using The Mom Test methodology.",
    icon: Users,
    image: "/screenshots/step-2-interviews.png",
  },
  {
    number: "03",
    title: "Track & Analyze",
    description: "Monitor validation progress, track pain points, current solutions, and customer insights in real-time.",
    icon: Zap,
    image: "/screenshots/step-3-dashboard.png",
  },
  {
    number: "04",
    title: "Make Decisions",
    description: "Use comprehensive analytics and insights to make data-driven product decisions and identify your early launch list.",
    icon: TrendingUp,
    image: "/screenshots/step-4-analytics.png",
  },
]

const featureCategories = {
  validation: {
    title: "Customer Validation",
    icon: Users,
    features: [
      {
        title: "One-on-One Interviews",
        description: "Conduct structured customer interviews using The Mom Test methodology. Track pain points, solutions, and insights.",
        image: "/screenshots/feature-interviews.png",
      },
      {
        title: "Online Validation Forms",
        description: "Share public validation forms with prospects. Collect structured feedback at scale with customizable questions.",
        image: "/screenshots/feature-forms.png",
      },
      {
        title: "Validation Analytics",
        description: "Comprehensive analytics dashboard with charts, trends, and insights to make data-driven product decisions.",
        image: "/screenshots/feature-analytics.png",
      },
    ],
  },
  insights: {
    title: "Insights & Patterns",
    icon: BarChart3,
    features: [
      {
        title: "Pain Point Analysis",
        description: "Identify and prioritize customer pain points. See frequency, severity, and patterns across all interviews.",
        image: "/screenshots/feature-pain-points.png",
      },
      {
        title: "Current Solutions",
        description: "Discover what customers are using today. Understand the competitive landscape and market gaps.",
        image: "/screenshots/feature-solutions.png",
      },
      {
        title: "Customer Quotes",
        description: "Capture and organize powerful customer quotes. Use them for marketing, product decisions, and investor pitches.",
        image: "/screenshots/feature-quotes.png",
      },
    ],
  },
  management: {
    title: "Product Management",
    icon: Settings,
    features: [
      {
        title: "Multi-Product Support",
        description: "Validate multiple products in one platform. Each product has its own validation data and analytics.",
        image: "/screenshots/feature-products.png",
      },
      {
        title: "Early Launch List",
        description: "Build and manage your early launch list. Track interest, commitment levels, and send launch announcements.",
        image: "/screenshots/feature-launch-list.png",
      },
      {
        title: "Follow-up Tracking",
        description: "Schedule and track follow-ups with prospects. Never lose track of important conversations.",
        image: "/screenshots/feature-follow-ups.png",
      },
    ],
  },
}

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <PublicNav />

      {/* Hero Section */}
      <section className="relative py-20 lg:py-32 overflow-hidden">
        {/* Background Gradient - KEEPING AS REQUESTED */}
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent" />
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-secondary/10 rounded-full blur-3xl" />

        <div className="container mx-auto px-4 lg:px-8 relative z-10">
          <motion.div
            className="max-w-5xl mx-auto text-center space-y-8"
            initial="initial"
            animate="animate"
            variants={staggerContainer}
          >
            <motion.div variants={fadeInUp} className="inline-block">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium backdrop-blur-sm">
                <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                Customer Validation Platform
              </div>
            </motion.div>

            <motion.h1
              variants={fadeInUp}
              className="text-5xl lg:text-7xl font-bold tracking-tight text-balance bg-gradient-to-br from-foreground via-foreground to-foreground/70 bg-clip-text text-transparent"
            >
              Validate Your Product Before
              <br />
              <span className="bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
                You Build It
              </span>
            </motion.h1>

            <motion.p
              variants={fadeInUp}
              className="text-xl lg:text-2xl text-muted-foreground text-balance max-w-3xl mx-auto leading-relaxed"
            >
              Stop guessing. Start validating. Use The Mom Test methodology to conduct customer interviews, collect
              structured feedback, and make data-driven product decisions with NuValidator.
            </motion.p>

            <motion.div
              variants={fadeInUp}
              className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4"
            >
              <Button size="lg" asChild className="text-base px-8 py-6 shadow-lg shadow-primary/20">
                <Link href="/register-organization">
                  Get Started <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                asChild
                className="text-base px-8 py-6 bg-background/50 backdrop-blur-sm border-2"
              >
                <Link href="/features">
                  Explore Features <ChevronRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
            </motion.div>

            {/* Trust Indicators */}
            <motion.div
              variants={fadeInUp}
              className="pt-12 flex flex-wrap items-center justify-center gap-8 text-sm text-muted-foreground"
            >
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-primary" />
                <span>No credit card required</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-primary" />
                <span>14-day free trial</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-primary" />
                <span>Cancel anytime</span>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Features Section - Tabbed Interface */}
      <section className="py-20 lg:py-32 bg-muted/30">
        <div className="container mx-auto px-4 lg:px-8">
          <motion.div
            className="max-w-7xl mx-auto"
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, margin: "-100px" }}
            variants={staggerContainer}
          >
            <motion.div className="text-center space-y-4 mb-16" variants={fadeInUp}>
              <h2 className="text-4xl lg:text-5xl font-bold">Everything You Need to Validate Your Product</h2>
              <p className="text-muted-foreground text-lg lg:text-xl max-w-2xl mx-auto">
                From customer interviews to analytics, we've got you covered with powerful validation tools built
                specifically for product discovery and market validation.
              </p>
            </motion.div>

            <Tabs defaultValue="financial" className="w-full">
              <div className="flex justify-center mb-12">
                <TabsList className="grid w-full max-w-2xl grid-cols-3 h-auto p-1.5 bg-background/50 backdrop-blur-sm border-2">
                  {Object.entries(featureCategories).map(([key, category]) => (
                    <TabsTrigger
                      key={key}
                      value={key}
                      className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-lg py-4 px-6 text-base font-semibold transition-all"
                    >
                      <div className="flex items-center gap-3">
                        <category.icon className="h-5 w-5" />
                        <span>{category.title}</span>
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
                    className="grid lg:grid-cols-3 gap-6 lg:gap-8"
                  >
                    {category.features.map((feature, index) => (
                      <motion.div
                        key={index}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.3, delay: index * 0.1 }}
                      >
                        <Card className="h-full overflow-hidden hover:shadow-xl transition-all duration-300 border-2 hover:border-primary/30 group">
                          <div className="relative h-48 bg-gradient-to-br from-primary/10 to-primary/5 overflow-hidden">
                            {/* Image Placeholder */}
                            <div className="absolute inset-0 flex items-center justify-center bg-muted/50">
                              <div className="text-center p-4">
                                <FileText className="h-12 w-12 text-muted-foreground/50 mx-auto mb-2" />
                                <p className="text-xs text-muted-foreground/70 font-mono">
                                  {feature.image.split("/").pop()}
                                </p>
                              </div>
                            </div>
                            {/* Uncomment when images are added:
                            <Image
                              src={feature.image}
                              alt={feature.title}
                              fill
                              className="object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                            */}
                          </div>
                          <CardHeader>
                            <CardTitle className="text-xl mb-2">{feature.title}</CardTitle>
                            <CardDescription className="text-base leading-relaxed">{feature.description}</CardDescription>
                          </CardHeader>
                        </Card>
                      </motion.div>
                    ))}
                  </motion.div>
                </TabsContent>
              ))}
            </Tabs>

            <motion.div className="text-center mt-12" variants={fadeInUp}>
              <Button size="lg" variant="outline" asChild>
                <Link href="/features">
                  View All Features <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* How It Works - Alternating Layout with Images */}
      <section className="py-20 lg:py-32">
        <div className="container mx-auto px-4 lg:px-8">
          <motion.div
            className="max-w-7xl mx-auto"
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, margin: "-100px" }}
            variants={staggerContainer}
          >
            <motion.div className="text-center space-y-4 mb-16" variants={fadeInUp}>
              <h2 className="text-4xl lg:text-5xl font-bold">How It Works</h2>
              <p className="text-muted-foreground text-lg lg:text-xl max-w-2xl mx-auto">
                Get started in minutes. Our intuitive platform makes customer validation simple and structured.
              </p>
            </motion.div>

            <div className="space-y-24 lg:space-y-32">
              {steps.map((step, index) => (
                <motion.div
                  key={index}
                  variants={fadeInUp}
                  className={`flex flex-col lg:flex-row items-center gap-8 lg:gap-12 ${
                    index % 2 === 1 ? "lg:flex-row-reverse" : ""
                  }`}
                >
                  {/* Content */}
                  <div className="flex-1 space-y-6">
                    <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-primary/10 border border-primary/20">
                      <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary to-primary/80 text-primary-foreground flex items-center justify-center text-lg font-bold shadow-lg shadow-primary/20">
                        {step.number}
                      </div>
                      <span className="text-sm font-semibold text-primary">{step.title}</span>
                    </div>
                    <h3 className="text-3xl lg:text-4xl font-bold">{step.title}</h3>
                    <p className="text-lg text-muted-foreground leading-relaxed">{step.description}</p>
                    <div className="flex items-center gap-4 pt-4">
                      <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center">
                        <step.icon className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                        <p className="font-semibold">Step {step.number}</p>
                        <p className="text-sm text-muted-foreground">Quick & Easy Setup</p>
                      </div>
                    </div>
                  </div>

                  {/* Image */}
                  <div className="flex-1 relative">
                    <div className="relative h-80 lg:h-96 rounded-2xl overflow-hidden border-2 border-primary/10 shadow-2xl bg-gradient-to-br from-primary/5 to-primary/10">
                      {/* Image Placeholder */}
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="text-center p-6">
                          <FileText className="h-16 w-16 text-muted-foreground/50 mx-auto mb-4" />
                          <p className="text-sm text-muted-foreground/70 font-mono mb-2">
                            {step.image.split("/").pop()}
                          </p>
                          <p className="text-xs text-muted-foreground/50 max-w-xs">
                            Screenshot placeholder - see comments in code for image requirements
                          </p>
                        </div>
                      </div>
                      {/* Uncomment when images are added:
                      <Image
                        src={step.image}
                        alt={step.title}
                        fill
                        className="object-cover"
                      />
                      */}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Social Proof - Logo Scroll */}
      <section className="py-12 lg:py-16 border-y bg-background/50">
        <div className="container mx-auto px-4 lg:px-8">
          <motion.div
            className="max-w-6xl mx-auto"
            initial="initial"
            whileInView="animate"
            viewport={{ once: true }}
            variants={staggerContainer}
          >
            <motion.div className="text-center space-y-4 mb-12" variants={fadeInUp}>
              <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                Trusted by Product Teams & Founders
              </p>
            </motion.div>

            {/* Infinite Scroll Logos */}
            <div className="relative overflow-hidden">
              <div className="flex animate-scroll gap-12 lg:gap-16">
                {[
                  "TechStart Inc.",
                  "Innovate Labs",
                  "ScaleUp Solutions",
                  "NextGen Products",
                  "LaunchPad Ventures",
                  "Product Studio",
                  "Startup Foundry",
                  "Build & Validate",
                ].map((org, index) => (
                  <div
                    key={index}
                    className="flex-shrink-0 flex items-center justify-center px-6 py-4 rounded-lg bg-muted/50 border border-border/50 hover:border-primary/20 transition-colors"
                  >
                    <span className="text-sm lg:text-base font-medium text-muted-foreground whitespace-nowrap">
                      {org}
                    </span>
                  </div>
                ))}
                {/* Duplicate for seamless loop */}
                {[
                  "TechStart Inc.",
                  "Innovate Labs",
                  "ScaleUp Solutions",
                  "NextGen Products",
                  "LaunchPad Ventures",
                  "Product Studio",
                  "Startup Foundry",
                  "Build & Validate",
                ].map((org, index) => (
                  <div
                    key={`duplicate-${index}`}
                    className="flex-shrink-0 flex items-center justify-center px-6 py-4 rounded-lg bg-muted/50 border border-border/50 hover:border-primary/20 transition-colors"
                  >
                    <span className="text-sm lg:text-base font-medium text-muted-foreground whitespace-nowrap">
                      {org}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Testimonials - Carousel */}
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
              <h2 className="text-4xl lg:text-5xl font-bold">Trusted by Product Teams Worldwide</h2>
              <p className="text-muted-foreground text-lg lg:text-xl max-w-2xl mx-auto">
                See what founders and product managers are saying about NuValidator
              </p>
            </motion.div>

            <div className="relative px-8 lg:px-16">
              <Carousel
                opts={{
                  align: "start",
                  loop: true,
                }}
                className="w-full"
              >
                <CarouselContent className="-ml-2 md:-ml-4">
                  {testimonials.map((testimonial, index) => (
                    <CarouselItem key={index} className="pl-2 md:pl-4 md:basis-1/2 lg:basis-1/3">
                      <Card className="h-full hover:shadow-xl transition-all duration-300 border-2 group">
                        <CardHeader>
                          <div className="flex items-start gap-4 mb-4">
                            <div className="relative h-16 w-16 rounded-full overflow-hidden border-2 border-primary/20 flex-shrink-0">
                              {/* Image Placeholder */}
                              <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-primary/20 to-primary/10">
                                <Users className="h-8 w-8 text-primary/50" />
                              </div>
                              {/* Uncomment when images are added:
                              <Image
                                src={testimonial.image}
                                alt={testimonial.name}
                                fill
                                className="object-cover"
                              />
                              */}
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center gap-1 mb-2">
                                {[...Array(testimonial.rating)].map((_, i) => (
                                  <Star key={i} className="h-4 w-4 fill-primary text-primary" />
                                ))}
                              </div>
                              <CardTitle className="text-lg mb-1">{testimonial.name}</CardTitle>
                              <p className="text-sm text-muted-foreground">
                                {testimonial.role} • {testimonial.organization}
                              </p>
                            </div>
                          </div>
                          <CardDescription className="text-base leading-relaxed italic">
                            "{testimonial.content}"
                          </CardDescription>
                        </CardHeader>
                      </Card>
                    </CarouselItem>
                  ))}
                </CarouselContent>
                <CarouselPrevious className="hidden lg:flex -left-12" />
                <CarouselNext className="hidden lg:flex -right-12" />
              </Carousel>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Security & Trust - Modern Card Layout */}
      <section className="py-20 lg:py-32">
        <div className="container mx-auto px-4 lg:px-8">
          <motion.div
            className="max-w-6xl mx-auto"
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, margin: "-100px" }}
            variants={staggerContainer}
          >
            <motion.div className="text-center space-y-4 mb-16" variants={fadeInUp}>
              <h2 className="text-4xl lg:text-5xl font-bold">Security & Privacy</h2>
              <p className="text-muted-foreground text-lg lg:text-xl max-w-2xl mx-auto">
                Your validation data is protected with enterprise-grade security and privacy standards.
              </p>
            </motion.div>

            <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
              {[
                {
                  icon: Lock,
                  title: "Bank-Level Encryption",
                  description: "All data is encrypted in transit and at rest with industry-standard protocols.",
                  gradient: "from-blue-500/20 to-cyan-500/20",
                },
                {
                  icon: Shield,
                  title: "Regular Audits",
                  description: "Complete audit trails for every action, ensuring transparency and accountability.",
                  gradient: "from-purple-500/20 to-pink-500/20",
                },
                {
                  icon: CheckCircle,
                  title: "Compliance Ready",
                  description: "Built to meet financial reporting standards and compliance requirements.",
                  gradient: "from-green-500/20 to-emerald-500/20",
                },
              ].map((item, index) => (
                <motion.div key={index} variants={fadeInUp}>
                  <Card className="h-full hover:shadow-xl transition-all duration-300 border-2 hover:border-primary/30 group overflow-hidden">
                    <div className={`h-2 bg-gradient-to-r ${item.gradient}`} />
                    <CardHeader>
                      <div className={`h-16 w-16 rounded-2xl bg-gradient-to-br ${item.gradient} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                        <item.icon className="h-8 w-8 text-primary" />
                      </div>
                      <CardTitle className="text-xl mb-2">{item.title}</CardTitle>
                      <CardDescription className="text-base leading-relaxed">{item.description}</CardDescription>
                    </CardHeader>
                  </Card>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-20 lg:py-32 bg-muted/30">
        <div className="container mx-auto px-4 lg:px-8">
          <motion.div
            className="max-w-4xl mx-auto"
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, margin: "-100px" }}
            variants={staggerContainer}
          >
            <motion.div className="text-center space-y-4 mb-16" variants={fadeInUp}>
              <div className="inline-flex items-center justify-center h-16 w-16 rounded-2xl bg-primary/10 mb-4">
                <HelpCircle className="h-8 w-8 text-primary" />
              </div>
              <h2 className="text-4xl lg:text-5xl font-bold">Frequently Asked Questions</h2>
              <p className="text-muted-foreground text-lg lg:text-xl max-w-2xl mx-auto">
                Everything you need to know about NuValidator
              </p>
            </motion.div>

            <Accordion type="single" collapsible className="w-full space-y-4">
              {[
                {
                  question: "What is NuValidator?",
                  answer:
                    "NuValidator is a comprehensive customer validation platform designed for product discovery and market validation. It helps you conduct structured customer interviews, collect feedback, and make data-driven product decisions using The Mom Test methodology.",
                },
                {
                  question: "How secure is my validation data?",
                  answer:
                    "Security is our top priority. We use bank-level encryption for data in transit and at rest, implement regular security audits, maintain complete audit trails, and follow industry best practices for data protection. Your validation data is stored securely and backed up regularly.",
                },
                {
                  question: "Can I validate multiple products?",
                  answer:
                    "Yes! NuValidator supports multi-product validation. You can create separate products, each with its own validation data, analytics, and insights. Perfect for product teams working on multiple products or features.",
                },
                {
                  question: "What is The Mom Test?",
                  answer:
                    "The Mom Test is a customer discovery methodology by Rob Fitzpatrick that focuses on asking about past behavior and specific problems rather than hypothetical solutions. NuValidator is built around this framework to help you get honest, actionable feedback from customers.",
                },
                {
                  question: "Do you provide interview scripts?",
                  answer:
                    "Yes! NuValidator includes ready-to-use interview scripts for different customer roles. These scripts follow The Mom Test principles and can be customized for your specific product and industry.",
                },
                {
                  question: "Can I export my validation data?",
                  answer:
                    "Absolutely! You can export all your validation data including interviews, form submissions, analytics, and insights. Export to Excel, CSV, or PDF formats for further analysis or sharing with your team.",
                },
                {
                  question: "Is NuValidator suitable for startups?",
                  answer:
                    "Yes! NuValidator is designed for startups, product teams, and entrepreneurs who want to validate their ideas before building. The platform scales from solo founders to large product teams.",
                },
                {
                  question: "How does the early launch list work?",
                  answer:
                    "NuValidator helps you build and manage your early launch list by tracking prospects who express interest. You can set a launch date, send bulk announcements, and track commitment levels to identify your most engaged early adopters.",
                },
              ].map((faq, index) => (
                <motion.div key={index} variants={fadeInUp}>
                  <Card className="border-2 hover:border-primary/20 transition-colors">
                    <AccordionItem value={`item-${index}`} className="border-0">
                      <AccordionTrigger className="px-6 py-4 text-left font-semibold text-lg hover:no-underline">
                        {faq.question}
                      </AccordionTrigger>
                      <AccordionContent className="px-6 pb-4 text-muted-foreground leading-relaxed">
                        {faq.answer}
                      </AccordionContent>
                    </AccordionItem>
                  </Card>
                </motion.div>
              ))}
            </Accordion>
          </motion.div>
        </div>
      </section>

      {/* Billing & Pricing Section */}
      <section className="py-20 lg:py-32">
        <div className="container mx-auto px-4 lg:px-8">
          <motion.div
            className="max-w-6xl mx-auto"
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, margin: "-100px" }}
            variants={staggerContainer}
          >
            <motion.div className="text-center space-y-4 mb-16" variants={fadeInUp}>
              <div className="inline-flex items-center justify-center h-16 w-16 rounded-2xl bg-primary/10 mb-4">
                <CreditCard className="h-8 w-8 text-primary" />
              </div>
              <h2 className="text-4xl lg:text-5xl font-bold">Simple, Transparent Pricing</h2>
              <p className="text-muted-foreground text-lg lg:text-xl max-w-2xl mx-auto">
                Choose the plan that works best for your validation needs. All plans include our core features.
              </p>
            </motion.div>

            <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
              {[
                {
                  name: "Starter",
                  price: "$29",
                  period: "per month",
                  description: "Perfect for solo founders and small teams",
                  features: [
                    "Up to 3 products",
                    "Unlimited interviews",
                    "Online validation forms",
                    "Basic analytics",
                    "Early launch list",
                    "Email support",
                  ],
                  popular: false,
                },
                {
                  name: "Professional",
                  price: "$79",
                  period: "per month",
                  description: "Ideal for growing product teams",
                  features: [
                    "Unlimited products",
                    "All Starter features",
                    "Advanced analytics",
                    "Insights & patterns",
                    "Follow-up tracking",
                    "Priority support",
                    "Export capabilities",
                  ],
                  popular: true,
                },
                {
                  name: "Enterprise",
                  price: "Custom",
                  period: "pricing",
                  description: "For large teams and agencies",
                  features: [
                    "Unlimited everything",
                    "All Professional features",
                    "Custom integrations",
                    "Dedicated account manager",
                    "Advanced security",
                    "24/7 support",
                    "Custom training",
                  ],
                  popular: false,
                },
              ].map((plan, index) => (
                <motion.div key={index} variants={fadeInUp}>
                  <Card
                    className={`h-full relative overflow-hidden transition-all duration-300 border-2 ${
                      plan.popular
                        ? "border-primary shadow-xl shadow-primary/20 scale-105"
                        : "hover:border-primary/20 hover:shadow-lg"
                    }`}
                  >
                    {plan.popular && (
                      <div className="absolute top-0 right-0 bg-gradient-to-r from-primary to-primary/80 text-primary-foreground px-4 py-1 text-xs font-semibold rounded-bl-lg">
                        Most Popular
                      </div>
                    )}
                    <CardHeader className="pt-8">
                      <div className="flex items-center gap-3 mb-2">
                        {plan.popular && <Sparkles className="h-5 w-5 text-primary" />}
                        <CardTitle className="text-2xl">{plan.name}</CardTitle>
                      </div>
                      <CardDescription className="text-base mb-4">{plan.description}</CardDescription>
                      <div className="flex items-baseline gap-2">
                        <span className="text-4xl lg:text-5xl font-bold">{plan.price}</span>
                        <span className="text-muted-foreground">{plan.period}</span>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <ul className="space-y-3">
                        {plan.features.map((feature, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <CheckCircle className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                            <span className="text-sm text-muted-foreground">{feature}</span>
                          </li>
                        ))}
                      </ul>
                      <Button
                        variant={plan.popular ? "default" : "outline"}
                        className="w-full mt-6"
                        size="lg"
                        asChild
                      >
                        <Link href={plan.name === "Enterprise" ? "/docs" : "/register-organization"}>
                          {plan.name === "Enterprise" ? "Contact Sales" : "Get Started"}
                        </Link>
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>

            <motion.div className="text-center mt-12" variants={fadeInUp}>
              <p className="text-sm text-muted-foreground mb-4">
                All plans include a 14-day free trial. No credit card required.
              </p>
              <p className="text-sm text-muted-foreground">
                Need help choosing? <Link href="/docs" className="text-primary hover:underline">Contact our team</Link>
              </p>
            </motion.div>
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
                  Ready to Validate Your Product?
                </motion.h2>
                <motion.p
                  variants={fadeInUp}
                  className="text-lg lg:text-xl text-primary-foreground/90 max-w-2xl mx-auto leading-relaxed"
                >
                  Join product teams around the world using NuValidator to make data-driven decisions and build products
                  customers actually want.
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
                    <Link href="/features">Learn More</Link>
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
