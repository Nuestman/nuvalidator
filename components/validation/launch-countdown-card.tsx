"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Calendar, Rocket, Clock } from "lucide-react"
import { format, differenceInDays, differenceInHours, differenceInMinutes } from "date-fns"
import { LaunchDateDialog } from "./launch-date-dialog"

interface LaunchCountdownCardProps {
  launchDate: Date | null
  announcementSent: boolean
  productId?: number
}

export function LaunchCountdownCard({ launchDate, announcementSent, productId }: LaunchCountdownCardProps) {
  const [timeRemaining, setTimeRemaining] = useState<{
    days: number
    hours: number
    minutes: number
    seconds: number
    isPast: boolean
  } | null>(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!launchDate) {
      setTimeRemaining(null)
      return
    }

    const updateCountdown = () => {
      const now = new Date()
      const launch = new Date(launchDate)
      const isPast = launch < now

      if (isPast) {
        setTimeRemaining({ days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true })
        return
      }

      const totalSeconds = Math.floor((launch.getTime() - now.getTime()) / 1000)
      const days = Math.floor(totalSeconds / 86400)
      const hours = Math.floor((totalSeconds % 86400) / 3600)
      const minutes = Math.floor((totalSeconds % 3600) / 60)
      const seconds = totalSeconds % 60

      setTimeRemaining({ days, hours, minutes, seconds, isPast: false })
    }

    updateCountdown()
    const interval = setInterval(updateCountdown, 1000)

    return () => {
      clearInterval(interval)
    }
  }, [launchDate])

  if (!launchDate) {
    return (
      <Card className="border-dashed border-2">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Launch Date
          </CardTitle>
          <CardDescription>
            Set the launch date to start the countdown
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            No launch date set. Set a launch date to enable countdown and send launch announcements.
          </p>
          <LaunchDateDialog open={open} onOpenChange={setOpen} productId={productId} />
          <Button onClick={() => setOpen(true)}>
            <Calendar className="h-4 w-4 mr-2" />
            Set Launch Date
          </Button>
        </CardContent>
      </Card>
    )
  }

  const launch = new Date(launchDate)
  const isPast = launch < new Date()

  return (
    <Card className={isPast ? "border-green-500 bg-green-50 dark:bg-green-950" : "border-primary/50 bg-primary/5"}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Rocket className="h-5 w-5" />
          Launch Countdown
        </CardTitle>
        <CardDescription>
          {isPast ? "Launch date has passed" : `Launching on ${format(launch, "PPP 'at' p")}`}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isPast ? (
          <div className="space-y-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-green-700 dark:text-green-400">
                🎉 We're Live!
              </p>
              <p className="text-sm text-muted-foreground mt-2">
                Launched on {format(launch, "PPP 'at' p")}
              </p>
            </div>
            {announcementSent && (
              <div className="p-3 bg-green-100 dark:bg-green-900 rounded-lg">
                <p className="text-sm text-green-800 dark:text-green-200">
                  ✓ Launch announcement sent to early launch list
                </p>
              </div>
            )}
          </div>
        ) : timeRemaining ? (
          <div className="space-y-4">
            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="p-3 bg-background rounded-lg border">
                <div className="text-2xl font-bold">{timeRemaining.days}</div>
                <div className="text-xs text-muted-foreground">Days</div>
              </div>
              <div className="p-3 bg-background rounded-lg border">
                <div className="text-2xl font-bold">{timeRemaining.hours}</div>
                <div className="text-xs text-muted-foreground">Hours</div>
              </div>
              <div className="p-3 bg-background rounded-lg border">
                <div className="text-2xl font-bold">{timeRemaining.minutes}</div>
                <div className="text-xs text-muted-foreground">Minutes</div>
              </div>
              <div className="p-3 bg-background rounded-lg border">
                <div className="text-2xl font-bold">{timeRemaining.seconds}</div>
                <div className="text-xs text-muted-foreground">Seconds</div>
              </div>
            </div>
            <div className="flex gap-2">
              <LaunchDateDialog open={open} onOpenChange={setOpen} currentDate={launchDate} productId={productId} />
              <Button variant="outline" onClick={() => setOpen(true)} className="flex-1">
                <Calendar className="h-4 w-4 mr-2" />
                Update Date
              </Button>
            </div>
          </div>
        ) : (
          <div className="text-center text-muted-foreground">
            <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>Calculating countdown...</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

