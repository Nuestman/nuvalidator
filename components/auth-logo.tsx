"use client"

import Image from "next/image"
import { useState } from "react"

export function AuthLogo({ className }: { className?: string }) {
  const [logoError, setLogoError] = useState(false)
  // Try multiple possible logo paths
  const logoPaths = [
    "/images/logos/default_logo.png",
    "/images/logos/default-logo.png",
    "/images/logos/default-logo.svg",
  ]
  const [currentLogoPath, setCurrentLogoPath] = useState(logoPaths[0])

  const handleImageError = () => {
    const currentIndex = logoPaths.indexOf(currentLogoPath)
    if (currentIndex < logoPaths.length - 1) {
      // Try next logo path
      setCurrentLogoPath(logoPaths[currentIndex + 1])
    } else {
      // All paths failed, show fallback
      setLogoError(true)
    }
  }

  return (
    <div className={`flex flex-col items-center justify-center gap-4 ${className || ""}`}>
      <div className="relative flex items-center justify-center">
        {!logoError ? (
          <div className="relative h-20 w-20 sm:h-24 sm:w-24">
            <Image
              src={currentLogoPath}
              alt="NuValidator Logo"
              fill
              className="object-contain drop-shadow-lg"
              onError={handleImageError}
              priority
            />
          </div>
        ) : (
          <div className="h-20 w-20 sm:h-24 sm:w-24 rounded-2xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center shadow-lg ring-4 ring-primary/10">
            <span className="text-primary-foreground font-bold text-2xl sm:text-3xl">NV</span>
          </div>
        )}
      </div>
      <div className="text-center space-y-1">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight bg-gradient-to-r from-primary via-primary/90 to-primary/70 bg-clip-text text-transparent drop-shadow-sm">
          NuValidator
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground font-medium tracking-wider uppercase">
          Customer Validation Platform
        </p>
      </div>
    </div>
  )
}

