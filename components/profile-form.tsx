"use client"

import type React from "react"
import { useState, useRef } from "react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { updateProfile, updateAvatar } from "@/app/actions/profile"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { User, Upload, X, Image as ImageIcon, Phone, Mail, Shield, Calendar } from "lucide-react"
import { Badge } from "@/components/ui/badge"

interface ProfileFormProps {
  user: {
    id: number
    full_name: string
    email: string
    role: string
    avatar_url?: string | null
  }
  memberInfo: {
    id?: number
    phone: string | null
    avatar_url: string | null
    address: string | null
    date_of_birth: Date | string | null
    membership_status: string
    joined_date: Date | string | null
  } | null
}

export function ProfileForm({ user, memberInfo }: ProfileFormProps) {
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)
  const [avatarError, setAvatarError] = useState("")
  const [avatarSuccess, setAvatarSuccess] = useState(false)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(memberInfo?.avatar_url || user.avatar_url || null)
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const router = useRouter()

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate file type
    if (!file.type.startsWith("image/")) {
      setError("Please select an image file")
      return
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be less than 5MB")
      return
    }

    setError("")
    setAvatarFile(file)

    // Create preview
    const reader = new FileReader()
    reader.onloadend = () => {
      setAvatarPreview(reader.result as string)
    }
    reader.readAsDataURL(file)
  }

  const handleRemoveAvatar = () => {
    setAvatarPreview(null)
    setAvatarFile(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  async function handleAvatarSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setUploading(true)
    setAvatarError("")
    setAvatarSuccess(false)

    try {
      const currentAvatar = memberInfo?.avatar_url || user.avatar_url || null
      if (!avatarFile && avatarPreview === currentAvatar) {
        setAvatarError("Please select a new image or remove the current one")
        setUploading(false)
        return
      }

      let avatarUrl: string | null = null

      // Upload avatar if a new file was selected
      if (avatarFile) {
        const uploadFormData = new FormData()
        uploadFormData.append("file", avatarFile)
        uploadFormData.append("category", "avatars")

        const uploadResponse = await fetch("/api/upload", {
          method: "POST",
          body: uploadFormData,
        })

        if (!uploadResponse.ok) {
          const uploadError = await uploadResponse.json()
          throw new Error(uploadError.error || "Failed to upload avatar")
        }

        const uploadResult = await uploadResponse.json()
        avatarUrl = uploadResult.url
      }

      // Create FormData for the server action
      const formData = new FormData()
      if (avatarUrl) {
        formData.append("avatar_url", avatarUrl)
      }
      if (!avatarPreview && currentAvatar) {
        formData.append("remove_avatar", "true")
      }

      const result = await updateAvatar(formData)

      if (result.error) {
        setAvatarError(result.error)
        setUploading(false)
      } else {
        setAvatarSuccess(true)
        setUploading(false)
        setAvatarFile(null)
        // Refresh the page to show updated data
        setTimeout(() => {
          router.refresh()
        }, 1000)
      }
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : "Failed to upload avatar")
      setUploading(false)
    }
  }

  async function handleProfileSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError("")
    setSuccess(false)

    try {
      // Create FormData manually from form inputs
      const form = e.currentTarget
      const formData = new FormData()
      
      const fullName = (form.querySelector('[name="full_name"]') as HTMLInputElement)?.value
      const phone = (form.querySelector('[name="phone"]') as HTMLInputElement)?.value
      const dateOfBirth = (form.querySelector('[name="date_of_birth"]') as HTMLInputElement)?.value
      const address = (form.querySelector('[name="address"]') as HTMLTextAreaElement)?.value

      if (fullName) formData.append("full_name", fullName)
      if (phone) formData.append("phone", phone)
      if (dateOfBirth) formData.append("date_of_birth", dateOfBirth)
      if (address) formData.append("address", address)

      const result = await updateProfile(formData)

      if (result.error) {
        setError(result.error)
        setLoading(false)
      } else {
        setSuccess(true)
        setLoading(false)
        // Refresh the page to show updated data
        setTimeout(() => {
          router.refresh()
        }, 1000)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update profile")
      setLoading(false)
    }
  }

  const formatDate = (date: Date | string | null) => {
    if (!date) return "N/A"
    return new Date(date).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {/* Account Information Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <User className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle>Account Information</CardTitle>
              <CardDescription>Your account details</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Mail className="h-4 w-4" />
              <Label>Email Address</Label>
            </div>
            <p className="text-sm font-medium">{user.email}</p>
            <p className="text-xs text-muted-foreground">Email cannot be changed. Contact an administrator if you need to update it.</p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Shield className="h-4 w-4" />
              <Label>Role</Label>
            </div>
            <Badge className="capitalize">{user.role.replace("_", " ")}</Badge>
            <p className="text-xs text-muted-foreground">Your role is assigned by an administrator.</p>
          </div>

          {memberInfo?.joined_date && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Calendar className="h-4 w-4" />
                <Label>Member Since</Label>
              </div>
              <p className="text-sm font-medium">{formatDate(memberInfo.joined_date)}</p>
            </div>
          )}

          {memberInfo?.membership_status && (
            <div className="space-y-2">
              <Label>Membership Status</Label>
              <Badge variant={memberInfo.membership_status === "active" ? "default" : "secondary"}>
                {memberInfo.membership_status}
              </Badge>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Avatar Upload Form - Separate */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Upload className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle>Profile Picture</CardTitle>
              <CardDescription>Upload or update your profile picture</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAvatarSubmit} className="space-y-4">
            {avatarError && (
              <Alert variant="destructive">
                <AlertDescription>{avatarError}</AlertDescription>
              </Alert>
            )}
            {avatarSuccess && (
              <Alert className="border-green-200 bg-green-50 dark:bg-green-950/20 dark:border-green-800">
                <AlertDescription className="text-green-800 dark:text-green-200">
                  Profile picture updated successfully!
                </AlertDescription>
              </Alert>
            )}

            <div className="flex items-start gap-4">
              <div className="flex-shrink-0">
                {avatarPreview ? (
                  <div className="relative">
                    <Image
                      src={avatarPreview}
                      alt="Profile picture"
                      width={96}
                      height={96}
                      className="rounded-full object-cover border-2 border-border"
                    />
                  </div>
                ) : (
                  <div className="h-24 w-24 rounded-full border-2 border-dashed border-muted-foreground/25 flex items-center justify-center bg-muted">
                    <ImageIcon className="h-8 w-8 text-muted-foreground" />
                  </div>
                )}
              </div>
              <div className="flex-1 space-y-2">
                <Input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  disabled={uploading}
                  className="cursor-pointer"
                />
                {avatarPreview && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleRemoveAvatar}
                    disabled={uploading}
                  >
                    <X className="mr-2 h-4 w-4" />
                    Remove
                  </Button>
                )}
                <p className="text-xs text-muted-foreground">JPG, PNG, or WebP. Max 5MB.</p>
                <Button type="submit" disabled={uploading || (!avatarFile && avatarPreview === (memberInfo?.avatar_url || user.avatar_url))}>
                  {uploading ? "Uploading..." : "Upload Picture"}
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Profile Update Form */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <User className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle>Update Profile</CardTitle>
              <CardDescription>Update your personal information</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleProfileSubmit} className="space-y-6">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            {success && (
              <Alert className="border-green-200 bg-green-50 dark:bg-green-950/20 dark:border-green-800">
                <AlertDescription className="text-green-800 dark:text-green-200">
                  Profile updated successfully!
                </AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="full_name">Full Name *</Label>
              <Input
                id="full_name"
                name="full_name"
                defaultValue={user.full_name}
                placeholder="John Doe"
                required
                disabled={loading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4" />
                  Phone Number
                </div>
              </Label>
              <Input
                id="phone"
                name="phone"
                type="tel"
                defaultValue={memberInfo?.phone || ""}
                placeholder="+1234567890"
                disabled={loading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="date_of_birth">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Date of Birth
                </div>
              </Label>
              <Input
                id="date_of_birth"
                name="date_of_birth"
                type="date"
                defaultValue={memberInfo?.date_of_birth ? new Date(memberInfo.date_of_birth).toISOString().split("T")[0] : ""}
                disabled={loading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="address">Address</Label>
              <Textarea
                id="address"
                name="address"
                defaultValue={memberInfo?.address || ""}
                placeholder="123 Main St, City, State, ZIP Code"
                disabled={loading}
                rows={3}
              />
            </div>

            {memberInfo?.joined_date && (
              <div className="space-y-2">
                <Label>Join Date (Read-only)</Label>
                <Input
                  value={formatDate(memberInfo.joined_date)}
                  disabled
                  className="bg-muted"
                />
                <p className="text-xs text-muted-foreground">Join date cannot be changed</p>
              </div>
            )}

            <div className="flex gap-4 pt-4">
              <Button type="button" variant="outline" onClick={() => router.back()} disabled={loading}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

