"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { submitOnlineForm } from "@/app/actions/validation"
import { Loader2, CheckCircle2 } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"

const formSchema = z.object({
  form_type: z.enum(["pastor", "administrator", "treasurer"]),
  submitter_name: z.string().min(1, "Name is required"),
  submitter_email: z.string().email("Valid email is required"),
  submitter_role: z.string().optional(),
  organization_name: z.string().optional(),
  organization_size: z.enum(["<50", "50-100", "100-250", "250-500", "500+"]).optional(),
  location: z.string().optional(),
  // Financial Management
  current_financial_tools: z.array(z.string()).optional(),
  financial_tools_other: z.string().optional(),
  financial_pain_points: z.array(z.string()).optional(),
  financial_pain_points_other: z.string().optional(),
  financial_reporting_frequency: z.string().optional(),
  financial_reporting_time: z.string().optional(),
  // Member Management
  current_member_tools: z.array(z.string()).optional(),
  member_tools_other: z.string().optional(),
  member_tracking_challenges: z.array(z.string()).optional(),
  member_tracking_challenges_other: z.string().optional(),
  // Attendance Tracking
  attendance_tracking_method: z.string().optional(),
  attendance_tracking_method_other: z.string().optional(),
  attendance_tracking_challenges: z.array(z.string()).optional(),
  attendance_tracking_challenges_other: z.string().optional(),
  attendance_frequency_need: z.string().optional(),
  // Reporting
  reporting_recipients: z.array(z.string()).optional(),
  reporting_recipients_other: z.string().optional(),
  reporting_challenges: z.array(z.string()).optional(),
  reporting_challenges_other: z.string().optional(),
  // Budget & Decision Making
  software_budget_range: z.string().optional(),
  decision_maker: z.string().optional(),
  decision_maker_other: z.string().optional(),
  // Additional
  additional_thoughts: z.string().optional(),
  // Early Launch List
  early_launch_interest: z.boolean().optional(),
  early_launch_email: z.string().email().optional().or(z.literal("")),
})

type FormValues = z.infer<typeof formSchema>

const financialToolsOptions = [
  "Excel/Google Sheets",
  "QuickBooks",
  "Church-specific software (e.g., Planning Center, Breeze)",
  "Paper/Manual tracking",
  "Other accounting software",
  "Other",
]

const financialPainPoints = [
  "Time-consuming to track income/expenses",
  "Difficult to create reports",
  "Hard to track who gave what",
  "Approval process is complicated",
  "Mistakes happen frequently",
  "Can't see trends easily",
  "Other",
]

const memberToolsOptions = [
  "Excel/Google Sheets",
  "Church-specific software",
  "Paper/Manual tracking",
  "Email/Contact lists",
  "Other",
]

const memberTrackingChallenges = [
  "Hard to track new members",
  "Can't see member history easily",
  "Attendance tracking is manual",
  "Member information is scattered",
  "Can't generate member reports",
  "Other",
]

const attendanceTrackingMethods = [
  "Sign-in sheets",
  "Manual count",
  "Software/app",
  "Don't track regularly",
  "Other",
]

const attendanceTrackingChallenges = [
  "Takes too much time",
  "Hard to track patterns",
  "Can't see who's missing",
  "Data gets lost",
  "No easy way to report",
  "Other",
]

const reportingRecipients = [
  "Church board",
  "Pastor",
  "Treasurer",
  "Finance committee",
  "Members",
  "Other",
]

const reportingChallenges = [
  "Takes too long to create",
  "Hard to format properly",
  "Can't include all needed data",
  "Have to create manually each time",
  "Other",
]

interface OnlineInterviewFormProps {
  productId: number
  productName?: string
}

export function OnlineInterviewForm({ productId, productName }: OnlineInterviewFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitStatus, setSubmitStatus] = useState<"idle" | "success" | "error">("idle")
  const [errorMessage, setErrorMessage] = useState("")

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      form_type: "pastor",
      submitter_name: "",
      submitter_email: "",
      submitter_role: "",
      organization_name: "",
      organization_size: undefined,
      location: "",
      // Financial Management
      current_financial_tools: [],
      financial_tools_other: "",
      financial_pain_points: [],
      financial_pain_points_other: "",
      financial_reporting_frequency: "",
      financial_reporting_time: "",
      // Member Management
      current_member_tools: [],
      member_tools_other: "",
      member_tracking_challenges: [],
      member_tracking_challenges_other: "",
      // Attendance Tracking
      attendance_tracking_method: "",
      attendance_tracking_method_other: "",
      attendance_tracking_challenges: [],
      attendance_tracking_challenges_other: "",
      attendance_frequency_need: "",
      // Reporting
      reporting_recipients: [],
      reporting_recipients_other: "",
      reporting_challenges: [],
      reporting_challenges_other: "",
      // Budget & Decision Making
      software_budget_range: "",
      decision_maker: "",
      decision_maker_other: "",
      // Additional
      additional_thoughts: "",
      // Early Launch List
      early_launch_interest: false,
      early_launch_email: "",
    },
  })

  const formType = form.watch("form_type")
  const showFinancialToolsOther = form.watch("current_financial_tools")?.includes("Other")
  const showFinancialPainOther = form.watch("financial_pain_points")?.includes("Other")
  const showMemberToolsOther = form.watch("current_member_tools")?.includes("Other")
  const showMemberChallengesOther = form.watch("member_tracking_challenges")?.includes("Other")
  const showAttendanceMethodOther = form.watch("attendance_tracking_method") === "Other"
  const showAttendanceChallengesOther = form.watch("attendance_tracking_challenges")?.includes("Other")
  const showReportingRecipientsOther = form.watch("reporting_recipients")?.includes("Other")
  const showReportingChallengesOther = form.watch("reporting_challenges")?.includes("Other")
  const showDecisionMakerOther = form.watch("decision_maker") === "Other"

  async function onSubmit(data: FormValues) {
    setIsSubmitting(true)
    setSubmitStatus("idle")
    setErrorMessage("")

    try {
      const formData = new FormData()
      
      // Basic info
      formData.append("form_type", data.form_type)
      formData.append("submitter_name", data.submitter_name)
      formData.append("submitter_email", data.submitter_email)
      if (data.submitter_role) formData.append("submitter_role", data.submitter_role)
      if (data.organization_name) formData.append("organization_name", data.organization_name)
      if (data.organization_size) formData.append("organization_size", data.organization_size)
      formData.append("product_id", productId.toString())
      if (data.location) formData.append("location", data.location)

      // Store all responses as JSON
      const responses = {
        ...data,
        submitted_at: new Date().toISOString(),
      }
      formData.append("responses", JSON.stringify(responses))

      const result = await submitOnlineForm(formData, productId)

      if (result.error) {
        setSubmitStatus("error")
        setErrorMessage(result.error)
      } else {
        setSubmitStatus("success")
        form.reset()
      }
    } catch (error: any) {
      setSubmitStatus("error")
      setErrorMessage(error.message || "Failed to submit form. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  if (submitStatus === "success") {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center py-8">
            <CheckCircle2 className="h-16 w-16 text-green-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold mb-2">Thank You!</h2>
            <p className="text-muted-foreground mb-4">
              Your responses have been submitted successfully. We really appreciate you taking the time to share your experience.
            </p>
            <Button
              onClick={() => {
                setSubmitStatus("idle")
                form.reset()
              }}
            >
              Submit Another Response
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        {/* Basic Information */}
        <Card>
          <CardHeader>
            <CardTitle>Basic Information</CardTitle>
            <CardDescription>
              Tell us a bit about yourself and your church
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField
              control={form.control}
              name="form_type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Your Role</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select your role" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="pastor">Pastor/Church Leader</SelectItem>
                      <SelectItem value="administrator">Church Administrator</SelectItem>
                      <SelectItem value="treasurer">Treasurer/Finance Manager</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid gap-4 md:grid-cols-2">
              <FormField
                control={form.control}
                name="submitter_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Your Name</FormLabel>
                    <FormControl>
                      <Input placeholder="John Doe" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="submitter_email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Your Email</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="john@church.org" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <FormField
                control={form.control}
                name="organization_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Organization Name (Optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="First Community Church" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="organization_size"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Organization Size (Optional)</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select size" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="<50">Less than 50</SelectItem>
                        <SelectItem value="50-100">50-100</SelectItem>
                        <SelectItem value="100-250">100-250</SelectItem>
                        <SelectItem value="250-500">250-500</SelectItem>
                        <SelectItem value="500+">500+</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="location"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Location (Optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="City, State" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        {/* Financial Management */}
        <Card>
          <CardHeader>
            <CardTitle>Financial Management</CardTitle>
            <CardDescription>
              How does your church currently handle finances?
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField
              control={form.control}
              name="current_financial_tools"
              render={() => (
                <FormItem>
                  <FormLabel>What tools do you currently use for financial management? (Select all that apply)</FormLabel>
                  <FormControl>
                    <div className="space-y-2">
                      {financialToolsOptions.map((option) => (
                        <FormField
                          key={option}
                          control={form.control}
                          name="current_financial_tools"
                          render={({ field }) => {
                            return (
                              <FormItem
                                key={option}
                                className="flex flex-row items-start space-x-3 space-y-0"
                              >
                                <FormControl>
                                  <Checkbox
                                    checked={field.value?.includes(option)}
                                    onCheckedChange={(checked) => {
                                      return checked
                                        ? field.onChange([...field.value!, option])
                                        : field.onChange(
                                            field.value?.filter(
                                              (value) => value !== option
                                            )
                                          )
                                    }}
                                  />
                                </FormControl>
                                <FormLabel className="font-normal cursor-pointer">
                                  {option}
                                </FormLabel>
                              </FormItem>
                            )
                          }}
                        />
                      ))}
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {showFinancialToolsOther && (
              <FormField
                control={form.control}
                name="financial_tools_other"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Please specify:</FormLabel>
                    <FormControl>
                      <Input placeholder="Other financial tools..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="financial_pain_points"
              render={() => (
                <FormItem>
                  <FormLabel>What are the biggest challenges with financial management? (Select all that apply)</FormLabel>
                  <FormControl>
                    <div className="space-y-2">
                      {financialPainPoints.map((point) => (
                        <FormField
                          key={point}
                          control={form.control}
                          name="financial_pain_points"
                          render={({ field }) => {
                            return (
                              <FormItem
                                key={point}
                                className="flex flex-row items-start space-x-3 space-y-0"
                              >
                                <FormControl>
                                  <Checkbox
                                    checked={field.value?.includes(point)}
                                    onCheckedChange={(checked) => {
                                      return checked
                                        ? field.onChange([...field.value!, point])
                                        : field.onChange(
                                            field.value?.filter(
                                              (value) => value !== point
                                            )
                                          )
                                    }}
                                  />
                                </FormControl>
                                <FormLabel className="font-normal cursor-pointer">
                                  {point}
                                </FormLabel>
                              </FormItem>
                            )
                          }}
                        />
                      ))}
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {showFinancialPainOther && (
              <FormField
                control={form.control}
                name="financial_pain_points_other"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Please specify:</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Other challenges..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <div className="grid gap-4 md:grid-cols-2">
              <FormField
                control={form.control}
                name="financial_reporting_frequency"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>How often do you create financial reports?</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select frequency" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="daily">Daily</SelectItem>
                        <SelectItem value="weekly">Weekly</SelectItem>
                        <SelectItem value="monthly">Monthly</SelectItem>
                        <SelectItem value="quarterly">Quarterly</SelectItem>
                        <SelectItem value="annually">Annually</SelectItem>
                        <SelectItem value="as_needed">As needed</SelectItem>
                        <SelectItem value="rarely">Rarely</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="financial_reporting_time"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>How long does it typically take to create a financial report?</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select time" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="<15min">Less than 15 minutes</SelectItem>
                        <SelectItem value="15-30min">15-30 minutes</SelectItem>
                        <SelectItem value="30-60min">30-60 minutes</SelectItem>
                        <SelectItem value="1-2hrs">1-2 hours</SelectItem>
                        <SelectItem value="2+hrs">More than 2 hours</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </CardContent>
        </Card>

        {/* Member Management */}
        <Card>
          <CardHeader>
            <CardTitle>Member Management</CardTitle>
            <CardDescription>
              How do you track church members?
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField
              control={form.control}
              name="current_member_tools"
              render={() => (
                <FormItem>
                  <FormLabel>What tools do you use for member management? (Select all that apply)</FormLabel>
                  <FormControl>
                    <div className="space-y-2">
                      {memberToolsOptions.map((option) => (
                        <FormField
                          key={option}
                          control={form.control}
                          name="current_member_tools"
                          render={({ field }) => {
                            return (
                              <FormItem
                                key={option}
                                className="flex flex-row items-start space-x-3 space-y-0"
                              >
                                <FormControl>
                                  <Checkbox
                                    checked={field.value?.includes(option)}
                                    onCheckedChange={(checked) => {
                                      return checked
                                        ? field.onChange([...field.value!, option])
                                        : field.onChange(
                                            field.value?.filter(
                                              (value) => value !== option
                                            )
                                          )
                                    }}
                                  />
                                </FormControl>
                                <FormLabel className="font-normal cursor-pointer">
                                  {option}
                                </FormLabel>
                              </FormItem>
                            )
                          }}
                        />
                      ))}
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {showMemberToolsOther && (
              <FormField
                control={form.control}
                name="member_tools_other"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Please specify:</FormLabel>
                    <FormControl>
                      <Input placeholder="Other member management tools..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="member_tracking_challenges"
              render={() => (
                <FormItem>
                  <FormLabel>What challenges do you face with member tracking? (Select all that apply)</FormLabel>
                  <FormControl>
                    <div className="space-y-2">
                      {memberTrackingChallenges.map((challenge) => (
                        <FormField
                          key={challenge}
                          control={form.control}
                          name="member_tracking_challenges"
                          render={({ field }) => {
                            return (
                              <FormItem
                                key={challenge}
                                className="flex flex-row items-start space-x-3 space-y-0"
                              >
                                <FormControl>
                                  <Checkbox
                                    checked={field.value?.includes(challenge)}
                                    onCheckedChange={(checked) => {
                                      return checked
                                        ? field.onChange([...field.value!, challenge])
                                        : field.onChange(
                                            field.value?.filter(
                                              (value) => value !== challenge
                                            )
                                          )
                                    }}
                                  />
                                </FormControl>
                                <FormLabel className="font-normal cursor-pointer">
                                  {challenge}
                                </FormLabel>
                              </FormItem>
                            )
                          }}
                        />
                      ))}
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {showMemberChallengesOther && (
              <FormField
                control={form.control}
                name="member_tracking_challenges_other"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Please specify:</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Other challenges..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
          </CardContent>
        </Card>

        {/* Attendance Tracking */}
        <Card>
          <CardHeader>
            <CardTitle>Member Attendance Tracking</CardTitle>
            <CardDescription>
              How do you track which members attend services?
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField
              control={form.control}
              name="attendance_tracking_method"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>How do you currently track attendance?</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select method" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {attendanceTrackingMethods.map((method) => (
                        <SelectItem key={method} value={method}>
                          {method}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {showAttendanceMethodOther && (
              <FormField
                control={form.control}
                name="attendance_tracking_method_other"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Please specify:</FormLabel>
                    <FormControl>
                      <Input placeholder="Other attendance tracking method..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="attendance_tracking_challenges"
              render={() => (
                <FormItem>
                  <FormLabel>What challenges do you face with attendance tracking? (Select all that apply)</FormLabel>
                  <FormControl>
                    <div className="space-y-2">
                      {attendanceTrackingChallenges.map((challenge) => (
                        <FormField
                          key={challenge}
                          control={form.control}
                          name="attendance_tracking_challenges"
                          render={({ field }) => {
                            return (
                              <FormItem
                                key={challenge}
                                className="flex flex-row items-start space-x-3 space-y-0"
                              >
                                <FormControl>
                                  <Checkbox
                                    checked={field.value?.includes(challenge)}
                                    onCheckedChange={(checked) => {
                                      return checked
                                        ? field.onChange([...field.value!, challenge])
                                        : field.onChange(
                                            field.value?.filter(
                                              (value) => value !== challenge
                                            )
                                          )
                                    }}
                                  />
                                </FormControl>
                                <FormLabel className="font-normal cursor-pointer">
                                  {challenge}
                                </FormLabel>
                              </FormItem>
                            )
                          }}
                        />
                      ))}
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {showAttendanceChallengesOther && (
              <FormField
                control={form.control}
                name="attendance_tracking_challenges_other"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Please specify:</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Other challenges..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="attendance_frequency_need"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>How often do you need to check attendance patterns or see who attended?</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select frequency" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="daily">Daily</SelectItem>
                      <SelectItem value="weekly">Weekly</SelectItem>
                      <SelectItem value="monthly">Monthly</SelectItem>
                      <SelectItem value="quarterly">Quarterly</SelectItem>
                      <SelectItem value="as_needed">As needed</SelectItem>
                      <SelectItem value="rarely">Rarely</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        {/* Reporting */}
        <Card>
          <CardHeader>
            <CardTitle>Reporting & Transparency</CardTitle>
            <CardDescription>
              Who needs to see reports and what challenges do you face?
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField
              control={form.control}
              name="reporting_recipients"
              render={() => (
                <FormItem>
                  <FormLabel>Who needs to see financial reports? (Select all that apply)</FormLabel>
                  <FormControl>
                    <div className="space-y-2">
                      {reportingRecipients.map((recipient) => (
                        <FormField
                          key={recipient}
                          control={form.control}
                          name="reporting_recipients"
                          render={({ field }) => {
                            return (
                              <FormItem
                                key={recipient}
                                className="flex flex-row items-start space-x-3 space-y-0"
                              >
                                <FormControl>
                                  <Checkbox
                                    checked={field.value?.includes(recipient)}
                                    onCheckedChange={(checked) => {
                                      return checked
                                        ? field.onChange([...field.value!, recipient])
                                        : field.onChange(
                                            field.value?.filter(
                                              (value) => value !== recipient
                                            )
                                          )
                                    }}
                                  />
                                </FormControl>
                                <FormLabel className="font-normal cursor-pointer">
                                  {recipient}
                                </FormLabel>
                              </FormItem>
                            )
                          }}
                        />
                      ))}
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {showReportingRecipientsOther && (
              <FormField
                control={form.control}
                name="reporting_recipients_other"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Please specify:</FormLabel>
                    <FormControl>
                      <Input placeholder="Other recipients..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="reporting_challenges"
              render={() => (
                <FormItem>
                  <FormLabel>What are the biggest challenges with creating reports? (Select all that apply)</FormLabel>
                  <FormControl>
                    <div className="space-y-2">
                      {reportingChallenges.map((challenge) => (
                        <FormField
                          key={challenge}
                          control={form.control}
                          name="reporting_challenges"
                          render={({ field }) => {
                            return (
                              <FormItem
                                key={challenge}
                                className="flex flex-row items-start space-x-3 space-y-0"
                              >
                                <FormControl>
                                  <Checkbox
                                    checked={field.value?.includes(challenge)}
                                    onCheckedChange={(checked) => {
                                      return checked
                                        ? field.onChange([...field.value!, challenge])
                                        : field.onChange(
                                            field.value?.filter(
                                              (value) => value !== challenge
                                            )
                                          )
                                    }}
                                  />
                                </FormControl>
                                <FormLabel className="font-normal cursor-pointer">
                                  {challenge}
                                </FormLabel>
                              </FormItem>
                            )
                          }}
                        />
                      ))}
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {showReportingChallengesOther && (
              <FormField
                control={form.control}
                name="reporting_challenges_other"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Please specify:</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Other challenges..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
          </CardContent>
        </Card>

        {/* Budget & Decision Making */}
        <Card>
          <CardHeader>
            <CardTitle>Budget & Decision Making</CardTitle>
            <CardDescription>
              Help us understand your decision-making process
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField
              control={form.control}
              name="software_budget_range"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>What's your typical budget range for software/tools? (Optional)</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select budget range" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="<25">Less than $25/month</SelectItem>
                      <SelectItem value="25-50">$25-50/month</SelectItem>
                      <SelectItem value="50-100">$50-100/month</SelectItem>
                      <SelectItem value="100-200">$100-200/month</SelectItem>
                      <SelectItem value="200+">More than $200/month</SelectItem>
                      <SelectItem value="varies">Varies</SelectItem>
                      <SelectItem value="no_budget">No budget allocated</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="decision_maker"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Who typically makes decisions about software purchases? (Optional)</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select decision maker" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="pastor">Pastor</SelectItem>
                      <SelectItem value="board">Church Board</SelectItem>
                      <SelectItem value="treasurer">Treasurer</SelectItem>
                      <SelectItem value="administrator">Administrator</SelectItem>
                      <SelectItem value="committee">Finance Committee</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {showDecisionMakerOther && (
              <FormField
                control={form.control}
                name="decision_maker_other"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Please specify:</FormLabel>
                    <FormControl>
                      <Input placeholder="Other decision maker..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
          </CardContent>
        </Card>

        {/* Additional Thoughts */}
        <Card>
          <CardHeader>
            <CardTitle>Additional Thoughts</CardTitle>
            <CardDescription>
              Anything else you'd like to share?
            </CardDescription>
          </CardHeader>
          <CardContent>
            <FormField
              control={form.control}
              name="additional_thoughts"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Textarea
                      placeholder="Share any additional thoughts, challenges, or ideas..."
                      className="min-h-[100px]"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        {/* Early Launch List */}
        <Card className="border-primary/50 bg-primary/5">
          <CardHeader>
            <CardTitle>Early Launch Interest</CardTitle>
            <CardDescription>
              We're building ChurchMGT to help churches like yours. Would you like to be notified when we launch?
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField
              control={form.control}
              name="early_launch_interest"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel className="cursor-pointer">
                      Yes, I'd like to be notified when ChurchMGT launches
                    </FormLabel>
                    <FormDescription>
                      We'll send you updates on our progress and notify you when the system is ready for early adopters.
                    </FormDescription>
                  </div>
                </FormItem>
              )}
            />

            {form.watch("early_launch_interest") && (
              <FormField
                control={form.control}
                name="early_launch_email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email for Launch Updates (Optional)</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder="your-email@church.org"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      If different from your email above, or if you'd like updates sent to a different address
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
          </CardContent>
        </Card>

        {submitStatus === "error" && (
          <Alert variant="destructive">
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        )}

        <div className="flex justify-end gap-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => form.reset()}
            disabled={isSubmitting}
          >
            Reset Form
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Submitting...
              </>
            ) : (
              "Submit Response"
            )}
          </Button>
        </div>
      </form>
    </Form>
  )
}

