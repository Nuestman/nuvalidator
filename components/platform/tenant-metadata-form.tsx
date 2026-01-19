"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { updateTenantMetadata } from "@/app/actions/platform"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"
import { format } from "date-fns"

interface Tenant {
  id: number
  plan_type: string | null
  subscription_status: string | null
  trial_ends_at: Date | null
  organization_type: string | null
  subdomain: string | null
}

interface TenantMetadataFormProps {
  tenant: Tenant
}

const ORGANIZATION_TYPES = [
  "Church",
  "NGO",
  "Non-profit",
  "Charity",
  "Foundation",
  "Ministry",
  "Religious Organization",
  "Community Organization",
  "other"
]

export function TenantMetadataForm({ tenant }: TenantMetadataFormProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  
  // Determine initial organization type value
  const getInitialOrgType = () => {
    if (!tenant.organization_type) return "none"
    const normalized = tenant.organization_type.trim()
    const match = ORGANIZATION_TYPES.find(type => 
      type.toLowerCase() === normalized.toLowerCase() && type !== "other"
    )
    return match || (normalized ? "other" : "none")
  }

  const [formData, setFormData] = useState({
    plan_type: tenant.plan_type || "none",
    subscription_status: tenant.subscription_status || "none",
    trial_ends_at: tenant.trial_ends_at ? format(new Date(tenant.trial_ends_at), "yyyy-MM-dd") : "",
    organization_type: getInitialOrgType(),
    organization_type_other: getInitialOrgType() === "other" ? tenant.organization_type || "" : "",
    subdomain: tenant.subdomain || "",
  })

  const isOtherOrgType = formData.organization_type === "other"

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const metadata: any = {}
      
      if (formData.plan_type !== (tenant.plan_type || "none")) {
        metadata.plan_type = formData.plan_type === "none" ? null : formData.plan_type
      }
      if (formData.subscription_status !== (tenant.subscription_status || "none")) {
        metadata.subscription_status = formData.subscription_status === "none" ? null : formData.subscription_status
      }
      if (formData.trial_ends_at !== (tenant.trial_ends_at ? format(new Date(tenant.trial_ends_at), "yyyy-MM-dd") : "")) {
        metadata.trial_ends_at = formData.trial_ends_at ? new Date(formData.trial_ends_at) : null
      }
      
      // Handle organization type
      const finalOrgType = formData.organization_type === "none" 
        ? null 
        : formData.organization_type === "other" 
          ? formData.organization_type_other.trim() || null
          : formData.organization_type
      
      if (finalOrgType !== tenant.organization_type) {
        metadata.organization_type = finalOrgType
      }
      
      // Handle subdomain
      if (formData.subdomain !== (tenant.subdomain || "")) {
        metadata.subdomain = formData.subdomain.trim() || null
      }

      if (Object.keys(metadata).length === 0) {
        toast("No changes to save", { icon: "ℹ️" })
        setLoading(false)
        return
      }

      const result = await updateTenantMetadata(tenant.id, metadata)
      if (result?.error) {
        toast.error(result.error)
      } else {
        toast.success("Metadata updated successfully")
        router.refresh()
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update metadata")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>SaaS Metadata</CardTitle>
        <CardDescription>
          Subscription and plan information (for future billing integration)
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="organization_type">Organization Type</Label>
              <Select
                value={formData.organization_type}
                onValueChange={(value) => {
                  setFormData({ 
                    ...formData, 
                    organization_type: value,
                    organization_type_other: value === "other" ? formData.organization_type_other : ""
                  })
                }}
              >
                <SelectTrigger id="organization_type" className="w-full">
                  <SelectValue placeholder="Select organization type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {ORGANIZATION_TYPES.filter(type => type !== "other").map((type) => (
                    <SelectItem key={type} value={type}>{type}</SelectItem>
                  ))}
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
              {isOtherOrgType && (
                <Input
                  id="organization_type_other"
                  value={formData.organization_type_other}
                  onChange={(e) => setFormData({ ...formData, organization_type_other: e.target.value })}
                  placeholder="Specify organization type"
                  className="w-full"
                />
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="plan_type">Plan Type</Label>
              <Select
                value={formData.plan_type}
                onValueChange={(value) => setFormData({ ...formData, plan_type: value })}
              >
                <SelectTrigger id="plan_type" className="w-full">
                  <SelectValue placeholder="Select plan type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  <SelectItem value="free">Free</SelectItem>
                  <SelectItem value="trial">Trial</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="subscription_status">Subscription Status</Label>
              <Select
                value={formData.subscription_status}
                onValueChange={(value) => setFormData({ ...formData, subscription_status: value })}
              >
                <SelectTrigger id="subscription_status" className="w-full">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="trialing">Trialing</SelectItem>
                  <SelectItem value="past_due">Past Due</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="trial_ends_at">Trial Ends At</Label>
              <Input
                id="trial_ends_at"
                type="date"
                value={formData.trial_ends_at}
                onChange={(e) => setFormData({ ...formData, trial_ends_at: e.target.value })}
                className="w-full"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="subdomain">Subdomain</Label>
              <Input
                id="subdomain"
                type="text"
                value={formData.subdomain}
                onChange={(e) => setFormData({ ...formData, subdomain: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') })}
                placeholder="e.g., mychurch"
                className="w-full"
              />
              <p className="text-xs text-muted-foreground">
                Lowercase letters, numbers, and hyphens only. Used for subdomain-based access.
              </p>
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t">
            <Button type="submit" disabled={loading} className="cursor-pointer min-w-[120px]">
              {loading ? "Saving..." : "Save Metadata"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

