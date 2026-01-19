"use server"

import { sql } from "@/lib/db"
import { getCurrentUser } from "@/lib/auth"
import {
  getUserNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  getUnreadNotificationCount,
} from "@/lib/notifications"

/**
 * Get user's notifications (server action wrapper)
 */
export async function getNotificationsAction(limit: number = 50) {
  const user = await getCurrentUser()
  if (!user || !user.tenant_id) {
    return { error: "Unauthorized" }
  }

  try {
    const notifications = await getUserNotifications(user.id, user.tenant_id, limit)
    return { success: true, notifications }
  } catch (error) {
    console.error("[Notifications] Error fetching notifications:", error)
    return { error: "Failed to fetch notifications" }
  }
}

/**
 * Mark notification as read (server action wrapper)
 */
export async function markAsReadAction(notificationId: number) {
  const user = await getCurrentUser()
  if (!user) {
    return { error: "Unauthorized" }
  }

  try {
    const success = await markNotificationAsRead(notificationId, user.id)
    return { success }
  } catch (error) {
    console.error("[Notifications] Error marking notification as read:", error)
    return { error: "Failed to mark notification as read" }
  }
}

/**
 * Mark all notifications as read (server action wrapper)
 */
export async function markAllAsReadAction() {
  const user = await getCurrentUser()
  if (!user || !user.tenant_id) {
    return { error: "Unauthorized" }
  }

  try {
    const success = await markAllNotificationsAsRead(user.id, user.tenant_id)
    return { success }
  } catch (error) {
    console.error("[Notifications] Error marking all notifications as read:", error)
    return { error: "Failed to mark all notifications as read" }
  }
}

/**
 * Get unread notification count (server action wrapper)
 */
export async function getUnreadCountAction() {
  const user = await getCurrentUser()
  if (!user || !user.tenant_id) {
    return { count: 0 }
  }

  try {
    const count = await getUnreadNotificationCount(user.id, user.tenant_id)
    return { count }
  } catch (error) {
    console.error("[Notifications] Error getting unread count:", error)
    return { count: 0 }
  }
}



