"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Check } from "lucide-react"
import { updatePlatformTheme } from "@/app/actions/platform-settings"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"

const themes = [
  {
    id: "default",
    name: "Professional Blue",
    description: "Clean and trustworthy blue theme",
    preview: "bg-gradient-to-br from-blue-500 to-blue-700",
  },
  {
    id: "warm",
    name: "Warm Community",
    description: "Welcoming orange and amber tones",
    preview: "bg-gradient-to-br from-orange-500 to-amber-600",
  },
  {
    id: "elegant",
    name: "Elegant Purple",
    description: "Sophisticated purple and violet theme",
    preview: "bg-gradient-to-br from-purple-500 to-violet-700",
  },
]

export function PlatformThemeSelector({ currentTheme }: { currentTheme: string }) {
  const [selectedTheme, setSelectedTheme] = useState(currentTheme)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  const handleThemeChange = async (themeId: string) => {
    setIsLoading(true)
    try {
      const result = await updatePlatformTheme(themeId)
      if ('error' in result && result.error) {
        toast.error(result.error)
      } else {
        setSelectedTheme(themeId)
        // Apply theme to document (affects frontend and dashboard defaults)
        document.documentElement.className = themeId === "default" ? "" : `theme-${themeId}`
        toast.success("Platform theme updated successfully")
        router.refresh()
      }
    } catch (error) {
      toast.error("Failed to update theme")
      console.error("Failed to update theme:", error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="text-sm font-medium">Platform Color Theme</label>
        <p className="text-sm text-muted-foreground">
          Choose the default color theme for frontend pages and dashboard (affects all tenants)
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        {themes.map((theme) => (
          <Card
            key={theme.id}
            className={`cursor-pointer transition-all hover:shadow-md ${
              selectedTheme === theme.id ? "ring-2 ring-primary" : ""
            }`}
            onClick={() => !isLoading && handleThemeChange(theme.id)}
          >
            <div className="p-4 space-y-3">
              <div className={`h-24 rounded-lg ${theme.preview} relative`}>
                {selectedTheme === theme.id && (
                  <div className="absolute top-2 right-2 h-6 w-6 rounded-full bg-white flex items-center justify-center">
                    <Check className="h-4 w-4 text-primary" />
                  </div>
                )}
              </div>
              <div>
                <h4 className="font-semibold">{theme.name}</h4>
                <p className="text-sm text-muted-foreground">{theme.description}</p>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}


