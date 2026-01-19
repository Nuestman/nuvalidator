"use server"

import { sql } from "@/lib/db"
import { getCurrentUser } from "@/lib/auth"
import { revalidatePath } from "next/cache"
import { deleteFile } from "@/lib/blob-storage"

export async function updateProfile(formData: FormData) {
  try {
    const currentUser = await getCurrentUser()
    if (!currentUser) {
      return { error: "Unauthorized. Please log in." }
    }

    const fullName = formData.get("full_name") as string
    const phone = formData.get("phone") as string
    const avatarUrl = formData.get("avatar_url") as string
    const removeAvatar = formData.get("remove_avatar") === "true"
    const dateOfBirth = formData.get("date_of_birth") as string
    const address = formData.get("address") as string

    if (!fullName || fullName.trim().length === 0) {
      return { error: "Full name is required" }
    }

    // Update user info
    await sql`
      UPDATE users
      SET full_name = ${fullName.trim()},
          updated_at = NOW()
      WHERE id = ${currentUser.id}
    `

    // Platform admins store avatar in users table, not members table
    if (currentUser.is_system_super_user) {
      // Update avatar in users table for platform admins
      const newAvatarUrl = removeAvatar ? null : avatarUrl || null
      await sql`
        UPDATE users
        SET avatar_url = ${newAvatarUrl},
            updated_at = NOW()
        WHERE id = ${currentUser.id}
      `
      
      // Delete old avatar if it was replaced or removed
      if (currentUser.avatar_url && (removeAvatar || (avatarUrl && avatarUrl !== currentUser.avatar_url))) {
        try {
          await deleteFile(currentUser.avatar_url)
        } catch (error) {
          console.error("[ChurchMGT] Error deleting old avatar:", error)
          // Continue even if deletion fails
        }
      }
    } else {
      // Get or create member record
      let memberResult: Array<{ id: number; avatar_url: string | null }>
      try {
        memberResult = await sql`
          SELECT id, COALESCE(avatar_url, NULL) as avatar_url 
          FROM members 
          WHERE user_id = ${currentUser.id} 
          LIMIT 1
        ` as Array<{ id: number; avatar_url: string | null }>
      } catch (error: any) {
        // If avatar_url column doesn't exist, query without it
        if (error?.code === "42703" || error?.message?.includes("avatar_url")) {
          const result = await sql`
            SELECT id FROM members WHERE user_id = ${currentUser.id} LIMIT 1
          ` as Array<{ id: number }>
          memberResult = result.map(r => ({ ...r, avatar_url: null }))
        } else {
          throw error
        }
      }

      let memberId: number
      let oldAvatarUrl: string | null = null

      if (memberResult.length === 0) {
        // Create member record if it doesn't exist
        try {
          // Try to insert with avatar_url column
          const newMember = await sql`
            INSERT INTO members (user_id, tenant_id, phone, avatar_url, date_of_birth, address)
            VALUES (${currentUser.id}, ${currentUser.tenant_id}, ${phone || null}, ${avatarUrl || null}, ${dateOfBirth || null}, ${address || null})
            RETURNING id, COALESCE(avatar_url, NULL) as avatar_url
          ` as Array<{ id: number; avatar_url: string | null }>
          memberId = newMember[0].id
        } catch (error: any) {
          // If avatar_url column doesn't exist, insert without it
          if (error?.code === "42703" || error?.message?.includes("avatar_url")) {
            const newMember = await sql`
              INSERT INTO members (user_id, tenant_id, phone, date_of_birth, address)
              VALUES (${currentUser.id}, ${currentUser.tenant_id}, ${phone || null}, ${dateOfBirth || null}, ${address || null})
              RETURNING id
            ` as Array<{ id: number }>
            memberId = newMember[0].id
            console.warn("[ChurchMGT] avatar_url column not found. Please run migration script 013_add_avatar_to_members.sql")
          } else {
            throw error
          }
        }
      } else {
        memberId = memberResult[0].id
        oldAvatarUrl = memberResult[0].avatar_url

        // Update member info
        const newAvatarUrl = removeAvatar ? null : avatarUrl || oldAvatarUrl
        
        try {
          // Try to update with all columns including avatar_url
          await sql`
            UPDATE members
            SET phone = ${phone || null},
                avatar_url = ${newAvatarUrl},
                date_of_birth = ${dateOfBirth || null},
                address = ${address || null},
                updated_at = NOW()
            WHERE id = ${memberId}
          `
        } catch (error: any) {
          // If avatar_url column doesn't exist, update without it
          if (error?.code === "42703" || error?.message?.includes("avatar_url")) {
            await sql`
              UPDATE members
              SET phone = ${phone || null},
                  date_of_birth = ${dateOfBirth || null},
                  address = ${address || null},
                  updated_at = NOW()
              WHERE id = ${memberId}
            `
            // Log warning that avatar_url column doesn't exist
            console.warn("[ChurchMGT] avatar_url column not found. Please run migration script 013_add_avatar_to_members.sql")
          } else {
            throw error
          }
        }

        // Delete old avatar if it was replaced or removed
        if (oldAvatarUrl && (removeAvatar || (avatarUrl && avatarUrl !== oldAvatarUrl))) {
          try {
            await deleteFile(oldAvatarUrl)
          } catch (error) {
            console.error("[ChurchMGT] Error deleting old avatar:", error)
            // Continue even if deletion fails
          }
        }
      }
    }

    revalidatePath("/dashboard/settings")
    revalidatePath("/dashboard/settings/profile")
    revalidatePath("/platform/settings")
    revalidatePath("/platform/settings/profile")
    return { success: true }
  } catch (error) {
    console.error("[ChurchMGT] Error updating profile:", error)
    return { error: "Failed to update profile" }
  }
}

export async function updateAvatar(formData: FormData) {
  try {
    const currentUser = await getCurrentUser()
    if (!currentUser) {
      return { error: "Unauthorized. Please log in." }
    }

    const avatarUrl = formData.get("avatar_url") as string | null
    const removeAvatar = formData.get("remove_avatar") === "true"

    // Platform admins store avatar in users table
    if (currentUser.is_system_super_user) {
      const newAvatarUrl = removeAvatar ? null : avatarUrl || null
      const oldAvatarUrl = currentUser.avatar_url || null
      
      await sql`
        UPDATE users
        SET avatar_url = ${newAvatarUrl},
            updated_at = NOW()
        WHERE id = ${currentUser.id}
      `
      
      // Delete old avatar if it was replaced or removed
      if (oldAvatarUrl && (removeAvatar || (avatarUrl && avatarUrl !== oldAvatarUrl))) {
        try {
          await deleteFile(oldAvatarUrl)
        } catch (error) {
          console.error("[ChurchMGT] Error deleting old avatar:", error)
          // Continue even if deletion fails
        }
      }
      
      revalidatePath("/platform/settings")
      revalidatePath("/platform/settings/profile")
      return { success: true }
    }

    // Get or create member record (for regular users)
    let memberResult: Array<{ id: number; avatar_url: string | null }>
    try {
      memberResult = await sql`
        SELECT id, COALESCE(avatar_url, NULL) as avatar_url 
        FROM members 
        WHERE user_id = ${currentUser.id} 
        LIMIT 1
      ` as Array<{ id: number; avatar_url: string | null }>
    } catch (error: any) {
      // If avatar_url column doesn't exist, query without it
      if (error?.code === "42703" || error?.message?.includes("avatar_url")) {
        const result = await sql`
          SELECT id FROM members WHERE user_id = ${currentUser.id} LIMIT 1
        ` as Array<{ id: number }>
        memberResult = result.map(r => ({ ...r, avatar_url: null }))
      } else {
        throw error
      }
    }

    let memberId: number
    let oldAvatarUrl: string | null = null

    if (memberResult.length === 0) {
      // Create member record if it doesn't exist
      try {
        // Try to insert with avatar_url column
        const newMember = await sql`
          INSERT INTO members (user_id, tenant_id, avatar_url)
          VALUES (${currentUser.id}, ${currentUser.tenant_id}, ${removeAvatar ? null : avatarUrl || null})
          RETURNING id, COALESCE(avatar_url, NULL) as avatar_url
        ` as Array<{ id: number; avatar_url: string | null }>
        memberId = newMember[0].id
      } catch (error: any) {
        // If avatar_url column doesn't exist, insert without it
        if (error?.code === "42703" || error?.message?.includes("avatar_url")) {
          const newMember = await sql`
            INSERT INTO members (user_id, tenant_id)
            VALUES (${currentUser.id}, ${currentUser.tenant_id})
            RETURNING id
          ` as Array<{ id: number }>
          memberId = newMember[0].id
          console.warn("[ChurchMGT] avatar_url column not found. Please run migration script 013_add_avatar_to_members.sql")
          return { error: "Avatar upload is not available. Please run migration script 013_add_avatar_to_members.sql" }
        } else {
          throw error
        }
      }
    } else {
      memberId = memberResult[0].id
      oldAvatarUrl = memberResult[0].avatar_url

      // Update avatar
      const newAvatarUrl = removeAvatar ? null : avatarUrl || oldAvatarUrl
      
      try {
        // Try to update with avatar_url column
        await sql`
          UPDATE members
          SET avatar_url = ${newAvatarUrl},
              updated_at = NOW()
          WHERE id = ${memberId}
        `
      } catch (error: any) {
        // If avatar_url column doesn't exist, return error
        if (error?.code === "42703" || error?.message?.includes("avatar_url")) {
          console.warn("[ChurchMGT] avatar_url column not found. Please run migration script 013_add_avatar_to_members.sql")
          return { error: "Avatar upload is not available. Please run migration script 013_add_avatar_to_members.sql" }
        } else {
          throw error
        }
      }

      // Delete old avatar if it was replaced or removed
      if (oldAvatarUrl && (removeAvatar || (avatarUrl && avatarUrl !== oldAvatarUrl))) {
        try {
          await deleteFile(oldAvatarUrl)
        } catch (error) {
          console.error("[ChurchMGT] Error deleting old avatar:", error)
          // Continue even if deletion fails
        }
      }
    }

    revalidatePath("/dashboard/settings")
    revalidatePath("/dashboard/settings/profile")
    revalidatePath("/platform/settings")
    revalidatePath("/platform/settings/profile")
    return { success: true }
  } catch (error) {
    console.error("[ChurchMGT] Error updating avatar:", error)
    return { error: "Failed to update avatar" }
  }
}

