"use client"

import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Upload, X, Image as ImageIcon } from "lucide-react"
import { updatePlatformLogo } from "@/app/actions/platform-settings"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"

interface PlatformLogoUploadProps {
  currentLogoUrl?: string
}

export function PlatformLogoUpload({ currentLogoUrl }: PlatformLogoUploadProps) {
  const [logoPreview, setLogoPreview] = useState<string | null>(currentLogoUrl || null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState("")
  const fileInputRef = useRef<HTMLInputElement>(null)
  const router = useRouter()

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith("image/")) {
      setError("Please select an image file")
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be less than 5MB")
      return
    }

    setError("")
    
    const reader = new FileReader()
    reader.onloadend = () => {
      setLogoPreview(reader.result as string)
    }
    reader.readAsDataURL(file)
  }

  const handleUpload = async () => {
    if (!logoPreview) {
      setError("Please select an image first")
      return
    }

    setUploading(true)
    setError("")

    try {
      const result = await updatePlatformLogo(logoPreview)
      
      if (result.error) {
        setError(result.error)
        toast.error(result.error)
      } else {
        toast.success("Platform logo updated successfully")
        router.refresh()
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to upload logo"
      setError(errorMessage)
      toast.error(errorMessage)
    } finally {
      setUploading(false)
    }
  }

  const handleRemove = async () => {
    setUploading(true)
    setError("")

    try {
      const result = await updatePlatformLogo("")
      
      if (result.error) {
        setError(result.error)
        toast.error(result.error)
      } else {
        setLogoPreview(null)
        if (fileInputRef.current) {
          fileInputRef.current.value = ""
        }
        toast.success("Platform logo removed successfully")
        router.refresh()
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to remove logo"
      setError(errorMessage)
      toast.error(errorMessage)
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Platform Logo</Label>
        <p className="text-sm text-muted-foreground">
          Upload the default platform logo (max 5MB, recommended: 200x200px or larger). This affects frontend pages and dashboard defaults.
        </p>
      </div>

      {error && (
        <div className="p-3 text-sm text-destructive bg-destructive/10 border border-destructive rounded-lg">
          {error}
        </div>
      )}

      <div className="flex gap-4">
        <div className="flex-shrink-0">
          {logoPreview ? (
            <div className="relative">
              <img
                src={logoPreview}
                alt="Platform logo"
                className="w-24 h-24 sm:w-32 sm:h-32 object-contain border rounded-lg bg-muted"
              />
            </div>
          ) : (
            <div className="w-24 h-24 sm:w-32 sm:h-32 border rounded-lg bg-muted flex items-center justify-center">
              <ImageIcon className="h-6 w-6 sm:h-8 sm:w-8 text-muted-foreground" />
            </div>
          )}
        </div>

        <div className="flex flex-col">
          <div className="flex-1 flex items-start">
            <Input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              disabled={uploading}
              className="cursor-pointer w-full"
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-2 flex-shrink-0">
            {logoPreview && (
              <>
                <Button
                  onClick={handleUpload}
                  disabled={uploading || logoPreview === currentLogoUrl}
                  size="sm"
                  className="w-full sm:w-auto cursor-pointer"
                >
                  <Upload className="mr-2 h-4 w-4" />
                  {uploading ? "Uploading..." : "Upload Logo"}
                </Button>
                <Button
                  onClick={handleRemove}
                  disabled={uploading}
                  variant="outline"
                  size="sm"
                  className="w-full sm:w-auto cursor-pointer"
                >
                  <X className="mr-2 h-4 w-4" />
                  Remove
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}


