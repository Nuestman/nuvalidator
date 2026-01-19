"use client"

import { useState, useEffect } from "react"
import { Bell, Check, CheckCheck, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  getNotificationsAction,
  markAsReadAction,
  markAllAsReadAction,
} from "@/app/actions/notifications"
import { formatDistanceToNow } from "date-fns"
import { cn } from "@/lib/utils"

interface Notification {
  id: number
  notification_type: string
  title: string | null
  body: string
  status: string
  priority: string
  created_at: Date | string
  metadata: Record<string, any>
}

interface NotificationCenterProps {
  onNotificationRead?: () => void
  onClose?: () => void
}

export function NotificationCenter({ onNotificationRead, onClose }: NotificationCenterProps) {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [markingAll, setMarkingAll] = useState(false)

  useEffect(() => {
    loadNotifications()
  }, [])

  async function loadNotifications() {
    setLoading(true)
    try {
      const result = await getNotificationsAction(50)
      if (result.success && result.notifications) {
        setNotifications(result.notifications as Notification[])
      }
    } catch (error) {
      console.error("[NotificationCenter] Error loading notifications:", error)
    } finally {
      setLoading(false)
    }
  }

  async function handleMarkAsRead(notificationId: number) {
    try {
      const result = await markAsReadAction(notificationId)
      if (result.success) {
        setNotifications((prev) =>
          prev.map((n) => (n.id === notificationId ? { ...n, status: "read" } : n))
        )
        onNotificationRead?.()
      }
    } catch (error) {
      console.error("[NotificationCenter] Error marking as read:", error)
    }
  }

  async function handleMarkAllAsRead() {
    setMarkingAll(true)
    try {
      const result = await markAllAsReadAction()
      if (result.success) {
        setNotifications((prev) => prev.map((n) => ({ ...n, status: "read" })))
        onNotificationRead?.()
      }
    } catch (error) {
      console.error("[NotificationCenter] Error marking all as read:", error)
    } finally {
      setMarkingAll(false)
    }
  }

  const unreadCount = notifications.filter((n) => n.status !== "read").length

  const priorityColors = {
    low: "border-l-gray-300",
    normal: "border-l-blue-500",
    high: "border-l-orange-500",
    urgent: "border-l-red-500",
  }

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "welcome_email":
        return "👋"
      case "password_reset":
        return "🔐"
      case "event_created":
        return "📅"
      case "prayer_request":
        return "🙏"
      case "announcement":
        return "📢"
      default:
        return "🔔"
    }
  }

  return (
    <div className="flex flex-col h-[500px]">
      <div className="flex items-center justify-between p-4 border-b">
        <div className="flex items-center gap-2">
          <Bell className="h-5 w-5" />
          <h3 className="font-semibold">Notifications</h3>
          {unreadCount > 0 && (
            <span className="text-xs text-muted-foreground">({unreadCount} unread)</span>
          )}
        </div>
        {unreadCount > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleMarkAllAsRead}
            disabled={markingAll}
            className="h-8"
          >
            {markingAll ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                <CheckCheck className="h-4 w-4 mr-1" />
                Mark all read
              </>
            )}
          </Button>
        )}
      </div>

      <ScrollArea className="flex-1">
        {loading ? (
          <div className="flex items-center justify-center h-32">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 text-center p-4">
            <Bell className="h-12 w-12 text-muted-foreground/50 mb-2" />
            <p className="text-sm text-muted-foreground">No notifications</p>
          </div>
        ) : (
          <div className="divide-y">
            {notifications.map((notification) => (
              <div
                key={notification.id}
                className={cn(
                  "p-4 hover:bg-muted/50 transition-colors cursor-pointer border-l-4",
                  notification.status !== "read" ? "bg-muted/30" : "",
                  priorityColors[notification.priority as keyof typeof priorityColors] ||
                    priorityColors.normal
                )}
                onClick={() => {
                  if (notification.status !== "read") {
                    handleMarkAsRead(notification.id)
                  }
                }}
              >
                <div className="flex items-start gap-3">
                  <div className="text-2xl flex-shrink-0">
                    {getNotificationIcon(notification.notification_type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    {notification.title && (
                      <h4 className="font-medium text-sm mb-1">{notification.title}</h4>
                    )}
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {notification.body}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {formatDistanceToNow(new Date(notification.created_at), {
                        addSuffix: true,
                      })}
                    </p>
                  </div>
                  {notification.status !== "read" && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 flex-shrink-0"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleMarkAsRead(notification.id)
                      }}
                    >
                      <Check className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  )
}

