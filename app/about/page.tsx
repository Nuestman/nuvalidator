"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Heart, Target, Zap, ArrowRight, Users, Shield, TrendingUp, CheckCircle } from "lucide-react"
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

const values = [
  {
    icon: Heart,
    title: "Our Mission",
    description:
      "To empower product teams and founders with structured validation tools that help them build products customers actually want, saving time and resources.",
    color: "from-red-500/20 to-pink-500/20",
  },
  {
    icon: Target,
    title: "Our Vision",
    description:
      "A world where every product is validated before it's built, reducing waste, increasing success rates, and helping teams make data-driven decisions.",
    color: "from-blue-500/20 to-cyan-500/20",
  },
  {
    icon: Zap,
    title: "Our Values",
    description:
      "Data-driven decisions, honest feedback, and structured validation guide everything we build. We're committed to helping you validate, not guess.",
    color: "from-yellow-500/20 to-orange-500/20",
  },
]

const stats = [
  { number: "100+", label: "Products Validated" },
  { number: "1K+", label: "Interviews Conducted" },
  { number: "99.9%", label: "Uptime" },
  { number: "24/7", label: "Support" },
]

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-background">
      <PublicNav />

      {/* Hero Section */}
      <section className="relative py-20 lg:py-32 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent" />
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-secondary/10 rounded-full blur-3xl" />

        <div className="container mx-auto px-4 lg:px-8 relative z-10">
          <motion.div
            className="max-w-4xl mx-auto text-center space-y-8"
            initial="initial"
            animate="animate"
            variants={staggerContainer}
          >
            <motion.div variants={fadeInUp} className="inline-block">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium backdrop-blur-sm">
                <Heart className="h-4 w-4" />
                Our Story
              </div>
            </motion.div>

            <motion.h1
              variants={fadeInUp}
              className="text-4xl lg:text-6xl font-bold tracking-tight text-balance bg-gradient-to-br from-foreground via-foreground to-foreground/70 bg-clip-text text-transparent"
            >
              Built for Product Teams,
              <br />
              <span className="bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
                By People Who Validate
              </span>
            </motion.h1>

            <motion.p
              variants={fadeInUp}
              className="text-xl lg:text-2xl text-muted-foreground text-balance max-w-2xl mx-auto leading-relaxed"
            >
              We believe that product validation should be structured, data-driven, and focused on what truly matters—building
              products customers actually want.
            </motion.p>
          </motion.div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-12 lg:py-16 border-y bg-muted/30">
        <div className="container mx-auto px-4 lg:px-8">
          <motion.div
            className="max-w-6xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-8"
            initial="initial"
            whileInView="animate"
            viewport={{ once: true }}
            variants={staggerContainer}
          >
            {stats.map((stat, index) => (
              <motion.div key={index} variants={fadeInUp} className="text-center">
                <div className="text-4xl lg:text-5xl font-bold bg-gradient-to-br from-primary to-primary/60 bg-clip-text text-transparent mb-2">
                  {stat.number}
                </div>
                <div className="text-sm lg:text-base text-muted-foreground">{stat.label}</div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Mission, Vision, Values */}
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
              <h2 className="text-3xl lg:text-4xl font-bold">What Drives Us</h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                Our core principles guide every decision we make and every feature we build.
              </p>
            </motion.div>

            <div className="grid lg:grid-cols-3 gap-6 lg:gap-8">
              {values.map((value, index) => (
                <motion.div key={index} variants={fadeInUp}>
                  <Card className="h-full hover:shadow-lg transition-all duration-300 border-2 hover:border-primary/20 group">
                    <CardHeader>
                      <div
                        className={`h-16 w-16 rounded-2xl bg-gradient-to-br ${value.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}
                      >
                        <value.icon className="h-8 w-8 text-primary" />
                      </div>
                      <CardTitle className="text-2xl mb-3">{value.title}</CardTitle>
                      <CardDescription className="text-base leading-relaxed">{value.description}</CardDescription>
                    </CardHeader>
                  </Card>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Story Section */}
      <section className="py-20 lg:py-32 bg-muted/30">
        <div className="container mx-auto px-4 lg:px-8">
          <motion.div
            className="max-w-4xl mx-auto"
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, margin: "-100px" }}
            variants={staggerContainer}
          >
            <motion.div className="space-y-8" variants={fadeInUp}>
              <h2 className="text-3xl lg:text-4xl font-bold text-center mb-12">Our Story</h2>

              <div className="space-y-6 text-muted-foreground leading-relaxed text-lg">
                <motion.p variants={fadeInUp}>
                  NuValidator was born out of a simple observation: product teams needed better tools to validate their
                  ideas before building. Too many startups were building products nobody wanted, wasting time and
                  resources on features that didn't solve real problems.
                </motion.p>

                <motion.p variants={fadeInUp}>
                  We set out to create a solution that would bring structure to customer validation using The Mom Test
                  methodology. The result is a comprehensive platform that handles everything from customer interviews
                  to analytics, all designed with data-driven decision making in mind.
                </motion.p>

                <motion.p variants={fadeInUp}>
                  Today, NuValidator serves product teams, founders, and entrepreneurs of all sizes, helping them validate
                  their ideas efficiently so they can focus on building products customers actually want.
                </motion.p>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Why Choose Us */}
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
              <h2 className="text-3xl lg:text-4xl font-bold">Why Choose NuValidator?</h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                We're not just another validation tool. We're your partners in product discovery.
              </p>
            </motion.div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                {
                  icon: Users,
                  title: "Validation-Focused",
                  description: "Built specifically for customer validation, following The Mom Test methodology.",
                },
                {
                  icon: Shield,
                  title: "Secure & Private",
                  description: "Enterprise-grade security with complete privacy protection for your validation data.",
                },
                {
                  icon: TrendingUp,
                  title: "Always Improving",
                  description: "Regular updates and new features based on feedback from product teams like yours.",
                },
                {
                  icon: CheckCircle,
                  title: "Easy to Use",
                  description: "Intuitive interface that your team will actually want to use for validation.",
                },
              ].map((item, index) => (
                <motion.div key={index} variants={fadeInUp}>
                  <Card className="h-full text-center hover:shadow-lg transition-all duration-300 border-2 hover:border-primary/20 group">
                    <CardHeader>
                      <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                        <item.icon className="h-6 w-6 text-primary" />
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
                  Join Us on This Journey
                </motion.h2>
                <motion.p
                  variants={fadeInUp}
                  className="text-lg lg:text-xl text-primary-foreground/90 max-w-2xl mx-auto leading-relaxed"
                >
                  Ready to transform how you validate your products? Start validating with NuValidator today.
                </motion.p>
                <motion.div variants={fadeInUp} className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
                  <Button size="lg" variant="secondary" asChild className="text-base px-8 py-6">
                    <Link href="/register-organization">
                      Get Started Today <ArrowRight className="ml-2 h-5 w-5" />
                    </Link>
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    asChild
                    className="text-base px-8 py-6 bg-transparent border-2 border-primary-foreground/20 text-primary-foreground hover:bg-primary-foreground/10"
                  >
                    <Link href="/features">Explore Features</Link>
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
