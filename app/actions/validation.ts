"use server"

import { sql } from "@/lib/db"
import { getCurrentUser } from "@/lib/auth"
import { revalidatePath } from "next/cache"

// Helper function to verify product ownership for tenants
async function verifyProductOwnership(productId: number, tenantId: number): Promise<boolean> {
  try {
    const result = await sql`
      SELECT tenant_id FROM products WHERE id = ${productId}
    ` as Array<{ tenant_id: number | null }>
    
    if (result.length === 0) {
      return false
    }
    
    return result[0].tenant_id === tenantId
  } catch (error) {
    console.error("[Validation] Error verifying product ownership:", error)
    return false
  }
}

// Helper function to check access to product (system super users have access to all, tenants only their own)
async function checkProductAccess(productId: number): Promise<{ authorized: boolean; error?: string }> {
  const user = await getCurrentUser()
  if (!user) {
    return { authorized: false, error: "Unauthorized" }
  }

  // System super users have access to all products
  if (user.is_system_super_user) {
    return { authorized: true }
  }

  // Tenants can only access their own products
  if (!user.tenant_id) {
    return { authorized: false, error: "No tenant assigned" }
  }

  const ownsProduct = await verifyProductOwnership(productId, user.tenant_id)
  if (!ownsProduct) {
    return { authorized: false, error: "Product not found" }
  }

  return { authorized: true }
}

// Types
export type InterviewType = "one_on_one" | "online_form"
export type IntervieweeRole = "pastor" | "administrator" | "treasurer" | "board_member" | "other"
export type ChurchSize = "<50" | "50-100" | "100-250" | "250-500" | "500+"
export type InterviewStatus = "scheduled" | "completed" | "cancelled" | "no_show"
export type CommitmentLevel = "none" | "low" | "medium" | "high"
export type FormType = "pastor" | "administrator" | "treasurer"

export interface CustomerInterview {
  id: number
  interview_type: InterviewType
  interviewee_name: string | null
  interviewee_email: string | null
  interviewee_role: IntervieweeRole | null
  organization_name: string | null
  organization_size: ChurchSize | null
  product_id: number | null
  location: string | null
  interview_date: Date
  interviewer_id: number | null
  status: InterviewStatus
  notes: string | null
  validation_score: number | null
  commitment_level: CommitmentLevel | null
  early_launch_interest: boolean | null
  early_launch_email: string | null
  created_at: Date
  updated_at: Date
}

export interface OnlineFormSubmission {
  id: number
  form_type: FormType
  submitter_name: string | null
  submitter_email: string | null
  submitter_role: string | null
  organization_name: string | null
  organization_size: ChurchSize | null
  product_id: number | null
  location: string | null
  responses: Record<string, any>
  status: string
  reviewed_by: number | null
  reviewed_at: Date | null
  notes: string | null
  early_launch_interest: boolean | null
  early_launch_email: string | null
  created_at: Date
  updated_at: Date
}

// List all customer interviews for a product
export async function listCustomerInterviews(productId: number) {
  const accessCheck = await checkProductAccess(productId)
  if (!accessCheck.authorized) {
    return { error: accessCheck.error || "Unauthorized" }
  }

  const user = await getCurrentUser()
  if (!user) {
    return { error: "Unauthorized" }
  }

  try {
    const interviews = await sql`
      SELECT 
        ci.*,
        u.full_name as interviewer_name,
        u.email as interviewer_email
      FROM customer_interviews ci
      LEFT JOIN users u ON ci.interviewer_id = u.id
      WHERE ci.product_id = ${productId}
      ORDER BY ci.interview_date DESC, ci.created_at DESC
    ` as Array<CustomerInterview & { interviewer_name: string | null; interviewer_email: string | null }>

    return { success: true, interviews }
  } catch (error: any) {
    console.error("[Validation] Error listing interviews:", error)
    return { error: `Failed to list interviews: ${error.message}` }
  }
}

// Get a single interview with all related data
export async function getCustomerInterview(interviewId: number) {
  const user = await getCurrentUser()
  if (!user) {
    return { error: "Unauthorized" }
  }

  try {
    const [interview] = await sql`
      SELECT 
        ci.*,
        u.full_name as interviewer_name,
        u.email as interviewer_email
      FROM customer_interviews ci
      LEFT JOIN users u ON ci.interviewer_id = u.id
      WHERE ci.id = ${interviewId}
    ` as Array<CustomerInterview & { interviewer_name: string | null; interviewer_email: string | null }>

    if (!interview) {
      return { error: "Interview not found" }
    }

    // Verify product ownership if user is not system super user
    if (!user.is_system_super_user && interview.product_id) {
      if (!user.tenant_id) {
        return { error: "No tenant assigned" }
      }
      const ownsProduct = await verifyProductOwnership(interview.product_id, user.tenant_id)
      if (!ownsProduct) {
        return { error: "Interview not found" }
      }
    }

    // Get related data
    const [responses, painPoints, solutions, quotes, followUps] = await Promise.all([
      sql`SELECT * FROM interview_responses WHERE interview_id = ${interviewId} ORDER BY created_at`,
      sql`SELECT * FROM interview_pain_points WHERE interview_id = ${interviewId} ORDER BY created_at`,
      sql`SELECT * FROM interview_current_solutions WHERE interview_id = ${interviewId} ORDER BY created_at`,
      sql`SELECT * FROM interview_quotes WHERE interview_id = ${interviewId} ORDER BY created_at`,
      sql`SELECT * FROM interview_follow_ups WHERE interview_id = ${interviewId} ORDER BY due_date, created_at`,
    ])

    return {
      success: true,
      interview,
      responses: responses as Array<any>,
      painPoints: painPoints as Array<any>,
      solutions: solutions as Array<any>,
      quotes: quotes as Array<any>,
      followUps: followUps as Array<any>,
    }
  } catch (error: any) {
    console.error("[Validation] Error getting interview:", error)
    return { error: `Failed to get interview: ${error.message}` }
  }
}

// Create a new customer interview
export async function createCustomerInterview(formData: FormData) {
  const user = await getCurrentUser()
  if (!user) {
    return { error: "Unauthorized" }
  }

  const productId = formData.get("product_id") ? parseInt(formData.get("product_id") as string) : null
  if (!productId) {
    return { error: "Product ID is required" }
  }

  // Verify product access
  const accessCheck = await checkProductAccess(productId)
  if (!accessCheck.authorized) {
    return { error: accessCheck.error || "Unauthorized" }
  }

  try {
    const interviewType = formData.get("interview_type") as InterviewType
    const intervieweeName = formData.get("interviewee_name") as string | null
    const intervieweeEmail = formData.get("interviewee_email") as string | null
    const intervieweeRole = formData.get("interviewee_role") as IntervieweeRole | null
    const organizationName = formData.get("organization_name") as string | null
    const organizationSize = formData.get("organization_size") as ChurchSize | null
    const location = formData.get("location") as string | null
    const interviewDate = formData.get("interview_date") as string
    const status = (formData.get("status") as InterviewStatus) || "completed"
    const notes = formData.get("notes") as string | null
    const validationScore = formData.get("validation_score") ? parseInt(formData.get("validation_score") as string) : null
    const commitmentLevel = formData.get("commitment_level") as CommitmentLevel | null
    const earlyLaunchInterest = formData.get("early_launch_interest") === "true" || formData.get("early_launch_interest") === "on"
    const earlyLaunchEmail = formData.get("early_launch_email") as string | null

    const interviews = await sql`
      INSERT INTO customer_interviews (
        interview_type,
        interviewee_name,
        interviewee_email,
        interviewee_role,
        organization_name,
        organization_size,
        product_id,
        location,
        interview_date,
        interviewer_id,
        status,
        notes,
        validation_score,
        commitment_level,
        early_launch_interest,
        early_launch_email
      ) VALUES (
        ${interviewType},
        ${intervieweeName},
        ${intervieweeEmail},
        ${intervieweeRole},
        ${organizationName},
        ${organizationSize},
        ${productId},
        ${location},
        ${interviewDate ? new Date(interviewDate) : new Date()},
        ${user.id},
        ${status},
        ${notes},
        ${validationScore},
        ${commitmentLevel},
        ${earlyLaunchInterest},
        ${earlyLaunchEmail || null}
      )
      RETURNING *
    ` as Array<CustomerInterview>

    const interviewId = interviews[0].id

    // Save pain points if provided
    const painPointsJson = formData.get("pain_points") as string | null
    if (painPointsJson) {
      try {
        const painPoints = JSON.parse(painPointsJson) as Array<{
          pain_point_description: string
          impact?: string
          frequency?: string
        }>
        
        for (const pp of painPoints) {
          await sql`
            INSERT INTO interview_pain_points (
              interview_id,
              pain_point_description,
              impact,
              frequency
            ) VALUES (
              ${interviewId},
              ${pp.pain_point_description},
              ${pp.impact || "medium"},
              ${pp.frequency || "occasionally"}
            )
          `
        }
      } catch (error) {
        console.error("[Validation] Error saving pain points:", error)
      }
    }

    // Save solutions if provided
    const solutionsJson = formData.get("solutions") as string | null
    if (solutionsJson) {
      try {
        const solutions = JSON.parse(solutionsJson) as Array<{
          tool_name: string
          solution_type: string
        }>
        
        for (const sol of solutions) {
          await sql`
            INSERT INTO interview_current_solutions (
              interview_id,
              tool_name,
              solution_type
            ) VALUES (
              ${interviewId},
              ${sol.tool_name},
              ${sol.solution_type}
            )
          `
        }
      } catch (error) {
        console.error("[Validation] Error saving solutions:", error)
      }
    }

    revalidatePath("/platform/validation")
    return { success: true, interview: interviews[0] }
  } catch (error: any) {
    console.error("[Validation] Error creating interview:", error)
    return { error: `Failed to create interview: ${error.message}` }
  }
}

// Update a customer interview
export async function updateCustomerInterview(interviewId: number, formData: FormData) {
  const user = await getCurrentUser()
  if (!user) {
    return { error: "Unauthorized" }
  }

  // First get the interview to verify ownership
  const [existingInterview] = await sql`
    SELECT product_id FROM customer_interviews WHERE id = ${interviewId}
  ` as Array<{ product_id: number | null }>

  if (!existingInterview) {
    return { error: "Interview not found" }
  }

  // Verify product access if user is not system super user
  if (!user.is_system_super_user && existingInterview.product_id) {
    const accessCheck = await checkProductAccess(existingInterview.product_id)
    if (!accessCheck.authorized) {
      return { error: accessCheck.error || "Unauthorized" }
    }
  }

  try {
    const intervieweeName = formData.get("interviewee_name") as string | null
    const intervieweeEmail = formData.get("interviewee_email") as string | null
    const intervieweeRole = formData.get("interviewee_role") as IntervieweeRole | null
    const organizationName = formData.get("organization_name") as string | null
    const organizationSize = formData.get("organization_size") as ChurchSize | null
    const productId = formData.get("product_id") ? parseInt(formData.get("product_id") as string) : null
    const location = formData.get("location") as string | null
    const interviewDate = formData.get("interview_date") as string
    const status = formData.get("status") as InterviewStatus
    const notes = formData.get("notes") as string | null
    const validationScore = formData.get("validation_score") ? parseInt(formData.get("validation_score") as string) : null
    const commitmentLevel = formData.get("commitment_level") as CommitmentLevel | null
    const earlyLaunchInterest = formData.get("early_launch_interest") === "true" || formData.get("early_launch_interest") === "on"
    const earlyLaunchEmail = formData.get("early_launch_email") as string | null

    const interviews = await sql`
      UPDATE customer_interviews
      SET
        interviewee_name = ${intervieweeName},
        interviewee_email = ${intervieweeEmail},
        interviewee_role = ${intervieweeRole},
        organization_name = ${organizationName},
        organization_size = ${organizationSize},
        location = ${location},
        interview_date = ${interviewDate ? new Date(interviewDate) : sql`interview_date`},
        status = ${status},
        notes = ${notes},
        validation_score = ${validationScore},
        commitment_level = ${commitmentLevel},
        early_launch_interest = ${earlyLaunchInterest},
        early_launch_email = ${earlyLaunchEmail || null},
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ${interviewId}
      RETURNING *
    ` as Array<CustomerInterview>

    if (interviews.length === 0) {
      return { error: "Interview not found" }
    }

    // Update pain points - delete existing and add new ones
    const painPointsJson = formData.get("pain_points") as string | null
    if (painPointsJson) {
      try {
        // Delete existing pain points
        await sql`DELETE FROM interview_pain_points WHERE interview_id = ${interviewId}`
        
        // Add new pain points
        const painPoints = JSON.parse(painPointsJson) as Array<{
          pain_point_description: string
          impact?: string
          frequency?: string
        }>
        
        for (const pp of painPoints) {
          await sql`
            INSERT INTO interview_pain_points (
              interview_id,
              pain_point_description,
              impact,
              frequency
            ) VALUES (
              ${interviewId},
              ${pp.pain_point_description},
              ${pp.impact || "medium"},
              ${pp.frequency || "occasionally"}
            )
          `
        }
      } catch (error) {
        console.error("[Validation] Error updating pain points:", error)
      }
    }

    // Update solutions - delete existing and add new ones
    const solutionsJson = formData.get("solutions") as string | null
    if (solutionsJson) {
      try {
        // Delete existing solutions
        await sql`DELETE FROM interview_current_solutions WHERE interview_id = ${interviewId}`
        
        // Add new solutions
        const solutions = JSON.parse(solutionsJson) as Array<{
          tool_name: string
          solution_type: string
        }>
        
        for (const sol of solutions) {
          await sql`
            INSERT INTO interview_current_solutions (
              interview_id,
              tool_name,
              solution_type
            ) VALUES (
              ${interviewId},
              ${sol.tool_name},
              ${sol.solution_type}
            )
          `
        }
      } catch (error) {
        console.error("[Validation] Error updating solutions:", error)
      }
    }

    revalidatePath("/platform/validation")
    revalidatePath(`/platform/validation/interviews/${interviewId}`)
    return { success: true, interview: interviews[0] }
  } catch (error: any) {
    console.error("[Validation] Error updating interview:", error)
    return { error: `Failed to update interview: ${error.message}` }
  }
}

// Create a follow-up action
export async function createFollowUp(formData: FormData) {
  const user = await getCurrentUser()
  if (!user) {
    return { error: "Unauthorized" }
  }

  const interviewId = parseInt(formData.get("interview_id") as string)
  const actionType = formData.get("action_type") as string
  const actionDescription = formData.get("action_description") as string | null
  const dueDate = formData.get("due_date") as string | null
  const notes = formData.get("notes") as string | null

  if (!interviewId || !actionType) {
    return { error: "Interview ID and action type are required" }
  }

  // Verify product access if user is not system super user
  if (!user.is_system_super_user) {
    const [interview] = await sql`
      SELECT product_id FROM customer_interviews WHERE id = ${interviewId}
    ` as Array<{ product_id: number | null }>

    if (!interview) {
      return { error: "Interview not found" }
    }

    if (interview.product_id) {
      const accessCheck = await checkProductAccess(interview.product_id)
      if (!accessCheck.authorized) {
        return { error: accessCheck.error || "Unauthorized" }
      }
    }
  }

  try {

    const followUps = await sql`
      INSERT INTO interview_follow_ups (
        interview_id,
        action_type,
        action_description,
        due_date,
        notes
      ) VALUES (
        ${interviewId},
        ${actionType},
        ${actionDescription},
        ${dueDate ? new Date(dueDate) : null},
        ${notes}
      )
      RETURNING *
    ` as Array<{
      id: number
      interview_id: number
      action_type: string
      action_description: string | null
      due_date: Date | null
      completed: boolean
      completed_at: Date | null
      notes: string | null
      created_at: Date
      updated_at: Date
    }>

    if (followUps.length === 0) {
      return { error: "Failed to create follow-up" }
    }

    const followUp = followUps[0]

    revalidatePath("/platform/validation")
    revalidatePath(`/platform/validation/interviews/${interviewId}`)
    return { success: true, followUp }
  } catch (error: any) {
    console.error("[Validation] Error creating follow-up:", error)
    return { error: `Failed to create follow-up: ${error.message}` }
  }
}

// Update a follow-up action
export async function updateFollowUp(
  followUpId: number,
  updates: { completed?: boolean; action_description?: string; due_date?: Date | null; notes?: string | null }
) {
  const user = await getCurrentUser()
  if (!user) {
    return { error: "Unauthorized" }
  }

  // Get interview_id and product_id first for verification
  const interviewData = await sql`
    SELECT fu.interview_id, ci.product_id 
    FROM interview_follow_ups fu
    JOIN customer_interviews ci ON fu.interview_id = ci.id
    WHERE fu.id = ${followUpId}
  ` as Array<{ interview_id: number; product_id: number | null }>

  if (interviewData.length === 0) {
    return { error: "Follow-up not found" }
  }

  const interviewId = interviewData[0].interview_id

  // Verify product access if user is not system super user
  if (!user.is_system_super_user && interviewData[0].product_id) {
    const accessCheck = await checkProductAccess(interviewData[0].product_id)
    if (!accessCheck.authorized) {
      return { error: accessCheck.error || "Unauthorized" }
    }
  }

  try {

    // Build update query based on what's provided
    if (updates.completed !== undefined) {
      await sql`
        UPDATE interview_follow_ups
        SET
          completed = ${updates.completed},
          completed_at = ${updates.completed ? new Date() : null},
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ${followUpId}
      `
    }

    if (updates.action_description !== undefined) {
      await sql`
        UPDATE interview_follow_ups
        SET
          action_description = ${updates.action_description},
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ${followUpId}
      `
    }

    if (updates.due_date !== undefined) {
      await sql`
        UPDATE interview_follow_ups
        SET
          due_date = ${updates.due_date},
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ${followUpId}
      `
    }

    if (updates.notes !== undefined) {
      await sql`
        UPDATE interview_follow_ups
        SET
          notes = ${updates.notes},
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ${followUpId}
      `
    }

    // Get updated follow-up
    const followUps = await sql`
      SELECT * FROM interview_follow_ups WHERE id = ${followUpId}
    ` as Array<any>

    if (followUps.length === 0) {
      return { error: "Follow-up not found after update" }
    }

    revalidatePath("/platform/validation")
    revalidatePath(`/platform/validation/interviews/${interviewId}`)

    return { success: true, followUp: followUps[0] }
  } catch (error: any) {
    console.error("[Validation] Error updating follow-up:", error)
    return { error: `Failed to update follow-up: ${error.message}` }
  }
}

// Delete a follow-up action
export async function deleteFollowUp(followUpId: number) {
  const user = await getCurrentUser()
  if (!user) {
    return { error: "Unauthorized" }
  }

  // Get interview_id and product_id before deleting for verification
  const interviewData = await sql`
    SELECT fu.interview_id, ci.product_id 
    FROM interview_follow_ups fu
    JOIN customer_interviews ci ON fu.interview_id = ci.id
    WHERE fu.id = ${followUpId}
  ` as Array<{ interview_id: number; product_id: number | null }>

  if (!interviewData || interviewData.length === 0) {
    return { error: "Follow-up not found" }
  }

  // Verify product access if user is not system super user
  if (!user.is_system_super_user && interviewData[0].product_id) {
    const accessCheck = await checkProductAccess(interviewData[0].product_id)
    if (!accessCheck.authorized) {
      return { error: accessCheck.error || "Unauthorized" }
    }
  }

  try {
    await sql`DELETE FROM interview_follow_ups WHERE id = ${followUpId}`

    revalidatePath("/platform/validation")
    if (interviewData) {
      revalidatePath(`/platform/validation/interviews/${interviewData.interview_id}`)
    }

    return { success: true }
  } catch (error: any) {
    console.error("[Validation] Error deleting follow-up:", error)
    return { error: `Failed to delete follow-up: ${error.message}` }
  }
}

// ========== SUBMISSION FOLLOW-UPS ==========

// Create a follow-up action for a form submission
export async function createSubmissionFollowUp(formData: FormData) {
  const user = await getCurrentUser()
  if (!user) {
    return { error: "Unauthorized" }
  }

  const submissionId = parseInt(formData.get("submission_id") as string)
  const actionType = formData.get("action_type") as string
  const actionDescription = formData.get("action_description") as string | null
  const dueDate = formData.get("due_date") as string | null
  const notes = formData.get("notes") as string | null

  if (!submissionId || !actionType) {
    return { error: "Submission ID and action type are required" }
  }

  // Verify product access if user is not system super user
  if (!user.is_system_super_user) {
    const [submission] = await sql`
      SELECT product_id FROM online_form_submissions WHERE id = ${submissionId}
    ` as Array<{ product_id: number | null }>

    if (!submission) {
      return { error: "Submission not found" }
    }

    if (submission.product_id) {
      const accessCheck = await checkProductAccess(submission.product_id)
      if (!accessCheck.authorized) {
        return { error: accessCheck.error || "Unauthorized" }
      }
    }
  }

  try {

    const followUps = await sql`
      INSERT INTO submission_follow_ups (
        submission_id,
        action_type,
        action_description,
        due_date,
        notes
      ) VALUES (
        ${submissionId},
        ${actionType},
        ${actionDescription},
        ${dueDate ? new Date(dueDate) : null},
        ${notes}
      )
      RETURNING *
    ` as Array<{
      id: number
      submission_id: number
      action_type: string
      action_description: string | null
      due_date: Date | null
      completed: boolean
      completed_at: Date | null
      notes: string | null
      created_at: Date
      updated_at: Date
    }>

    if (followUps.length === 0) {
      return { error: "Failed to create follow-up" }
    }

    const followUp = followUps[0]

    revalidatePath("/platform/validation")
    revalidatePath(`/platform/validation/submissions/${submissionId}`)
    return { success: true, followUp }
  } catch (error: any) {
    console.error("[Validation] Error creating submission follow-up:", error)
    return { error: `Failed to create follow-up: ${error.message}` }
  }
}

// Update a submission follow-up action
export async function updateSubmissionFollowUp(
  followUpId: number,
  updates: { completed?: boolean; action_description?: string; due_date?: Date | null; notes?: string | null }
) {
  const user = await getCurrentUser()
  if (!user) {
    return { error: "Unauthorized" }
  }

  // Get submission_id and product_id first for verification
  const submissionData = await sql`
    SELECT fu.submission_id, ofs.product_id 
    FROM submission_follow_ups fu
    JOIN online_form_submissions ofs ON fu.submission_id = ofs.id
    WHERE fu.id = ${followUpId}
  ` as Array<{ submission_id: number; product_id: number | null }>

  if (submissionData.length === 0) {
    return { error: "Follow-up not found" }
  }

  const submissionId = submissionData[0].submission_id

  // Verify product access if user is not system super user
  if (!user.is_system_super_user && submissionData[0].product_id) {
    const accessCheck = await checkProductAccess(submissionData[0].product_id)
    if (!accessCheck.authorized) {
      return { error: accessCheck.error || "Unauthorized" }
    }
  }

  try {

    // Build update query based on what's provided
    if (updates.completed !== undefined) {
      await sql`
        UPDATE submission_follow_ups
        SET
          completed = ${updates.completed},
          completed_at = ${updates.completed ? new Date() : null},
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ${followUpId}
      `
    }

    if (updates.action_description !== undefined) {
      await sql`
        UPDATE submission_follow_ups
        SET
          action_description = ${updates.action_description},
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ${followUpId}
      `
    }

    if (updates.due_date !== undefined) {
      await sql`
        UPDATE submission_follow_ups
        SET
          due_date = ${updates.due_date},
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ${followUpId}
      `
    }

    if (updates.notes !== undefined) {
      await sql`
        UPDATE submission_follow_ups
        SET
          notes = ${updates.notes},
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ${followUpId}
      `
    }

    // Get updated follow-up
    const followUps = await sql`
      SELECT * FROM submission_follow_ups WHERE id = ${followUpId}
    ` as Array<any>

    if (followUps.length === 0) {
      return { error: "Follow-up not found after update" }
    }

    revalidatePath("/platform/validation")
    revalidatePath(`/platform/validation/submissions/${submissionId}`)
    return { success: true, followUp: followUps[0] }
  } catch (error: any) {
    console.error("[Validation] Error updating submission follow-up:", error)
    return { error: `Failed to update follow-up: ${error.message}` }
  }
}

// Delete a submission follow-up action
export async function deleteSubmissionFollowUp(followUpId: number) {
  const user = await getCurrentUser()
  if (!user) {
    return { error: "Unauthorized" }
  }

  // Get submission_id and product_id before deleting for verification
  const submissionData = await sql`
    SELECT fu.submission_id, ofs.product_id 
    FROM submission_follow_ups fu
    JOIN online_form_submissions ofs ON fu.submission_id = ofs.id
    WHERE fu.id = ${followUpId}
  ` as Array<{ submission_id: number; product_id: number | null }>

  if (!submissionData || submissionData.length === 0) {
    return { error: "Follow-up not found" }
  }

  // Verify product access if user is not system super user
  if (!user.is_system_super_user && submissionData[0].product_id) {
    const accessCheck = await checkProductAccess(submissionData[0].product_id)
    if (!accessCheck.authorized) {
      return { error: accessCheck.error || "Unauthorized" }
    }
  }

  try {
    await sql`DELETE FROM submission_follow_ups WHERE id = ${followUpId}`

    revalidatePath("/platform/validation")
    if (submissionData) {
      revalidatePath(`/platform/validation/submissions/${submissionData.submission_id}`)
    }

    return { success: true }
  } catch (error: any) {
    console.error("[Validation] Error deleting submission follow-up:", error)
    return { error: `Failed to delete follow-up: ${error.message}` }
  }
}

// List all online form submissions for a product
export async function listOnlineFormSubmissions(productId: number) {
  const user = await getCurrentUser()
  if (!user) {
    return { error: "Unauthorized" }
  }

  // Verify product access if user is not system super user
  if (!user.is_system_super_user) {
    const accessCheck = await checkProductAccess(productId)
    if (!accessCheck.authorized) {
      return { error: accessCheck.error || "Unauthorized" }
    }
  }

  try {
    const submissions = await sql`
      SELECT 
        ofs.*,
        u.full_name as reviewer_name
      FROM online_form_submissions ofs
      LEFT JOIN users u ON ofs.reviewed_by = u.id
      WHERE ofs.product_id = ${productId}
      ORDER BY ofs.created_at DESC
    ` as Array<OnlineFormSubmission & { reviewer_name: string | null }>

    return { success: true, submissions }
  } catch (error: any) {
    console.error("[Validation] Error listing form submissions:", error)
    return { error: `Failed to list submissions: ${error.message}` }
  }
}

// Get a single form submission
export async function getOnlineFormSubmission(submissionId: number) {
  const user = await getCurrentUser()
  if (!user) {
    return { error: "Unauthorized" }
  }

  try {
    const [submission] = await sql`
      SELECT 
        ofs.*,
        u.full_name as reviewer_name
      FROM online_form_submissions ofs
      LEFT JOIN users u ON ofs.reviewed_by = u.id
      WHERE ofs.id = ${submissionId}
    ` as Array<OnlineFormSubmission & { reviewer_name: string | null }>

    if (!submission) {
      return { error: "Submission not found" }
    }

    // Verify product access if user is not system super user
    if (!user.is_system_super_user && submission.product_id) {
      const accessCheck = await checkProductAccess(submission.product_id)
      if (!accessCheck.authorized) {
        return { error: accessCheck.error || "Unauthorized" }
      }
    }

    // Get follow-ups for this submission
    const followUps = await sql`
      SELECT * FROM submission_follow_ups 
      WHERE submission_id = ${submissionId} 
      ORDER BY created_at DESC
    ` as Array<{
      id: number
      submission_id: number
      action_type: string
      action_description: string | null
      due_date: Date | null
      completed: boolean
      completed_at: Date | null
      notes: string | null
      created_at: Date
      updated_at: Date
    }>

    return { success: true, submission, followUps }
  } catch (error: any) {
    console.error("[Validation] Error getting submission:", error)
    return { error: `Failed to get submission: ${error.message}` }
  }
}

// Submit online form (public endpoint - no auth required)
export async function submitOnlineForm(formData: FormData, productId: number) {
  try {
    const formType = formData.get("form_type") as FormType
    const submitterName = formData.get("submitter_name") as string | null
    const submitterEmail = formData.get("submitter_email") as string | null
    const submitterRole = formData.get("submitter_role") as string | null
    const organizationName = formData.get("organization_name") as string | null
    const organizationSize = formData.get("organization_size") as ChurchSize | null
    const location = formData.get("location") as string | null
    const responsesJson = formData.get("responses") as string

    if (!formType || !responsesJson || !productId) {
      return { error: "Form type, responses, and product ID are required" }
    }

    let responses: Record<string, any>
    try {
      responses = JSON.parse(responsesJson)
    } catch {
      return { error: "Invalid responses format" }
    }

    // Extract early launch interest from responses
    const earlyLaunchInterest = responses.early_launch_interest === true
    const earlyLaunchEmail = responses.early_launch_email || null

    const submissions = await sql`
      INSERT INTO online_form_submissions (
        form_type,
        submitter_name,
        submitter_email,
        submitter_role,
        organization_name,
        organization_size,
        location,
        responses,
        status,
        early_launch_interest,
        early_launch_email,
        product_id
      ) VALUES (
        ${formType},
        ${submitterName},
        ${submitterEmail},
        ${submitterRole},
        ${organizationName},
        ${organizationSize},
        ${location},
        ${JSON.stringify(responses)}::jsonb,
        'submitted',
        ${earlyLaunchInterest},
        ${earlyLaunchEmail},
        ${productId}
      )
      RETURNING *
    ` as Array<OnlineFormSubmission>

    revalidatePath("/platform/validation")
    return { success: true, submission: submissions[0] }
  } catch (error: any) {
    console.error("[Validation] Error submitting form:", error)
    return { error: `Failed to submit form: ${error.message}` }
  }
}

// Update form submission status (review, follow up, etc.)
export async function updateFormSubmissionStatus(
  submissionId: number,
  status: string,
  notes?: string
) {
  const user = await getCurrentUser()
  if (!user) {
    return { error: "Unauthorized" }
  }

  // First get the submission to verify ownership
  const [existingSubmission] = await sql`
    SELECT product_id FROM online_form_submissions WHERE id = ${submissionId}
  ` as Array<{ product_id: number | null }>

  if (!existingSubmission) {
    return { error: "Submission not found" }
  }

  // Verify product access if user is not system super user
  if (!user.is_system_super_user && existingSubmission.product_id) {
    const accessCheck = await checkProductAccess(existingSubmission.product_id)
    if (!accessCheck.authorized) {
      return { error: accessCheck.error || "Unauthorized" }
    }
  }

  try {
    const submissions = await sql`
      UPDATE online_form_submissions
      SET
        status = ${status},
        reviewed_by = ${status !== "submitted" ? user.id : null},
        reviewed_at = ${status !== "submitted" ? new Date() : null},
        notes = ${notes || null},
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ${submissionId}
      RETURNING *
    ` as Array<OnlineFormSubmission>

    if (submissions.length === 0) {
      return { error: "Submission not found" }
    }

    revalidatePath("/platform/validation")
    return { success: true, submission: submissions[0] }
  } catch (error: any) {
    console.error("[Validation] Error updating submission:", error)
    return { error: `Failed to update submission: ${error.message}` }
  }
}

// Get early launch list
// Get launch date settings (product-scoped)
export async function getLaunchDate(productId?: number) {
  const user = await getCurrentUser()
  if (!user) {
    return { error: "Unauthorized" }
  }

  // If productId is provided, verify access
  if (productId && !user.is_system_super_user) {
    const accessCheck = await checkProductAccess(productId)
    if (!accessCheck.authorized) {
      return { error: accessCheck.error || "Unauthorized" }
    }
  }

  try {
    // Check if table exists first
    const tableExists = await sql`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'platform_launch_settings'
      )
    ` as Array<{ exists: boolean }>

    if (!tableExists[0]?.exists) {
      // Table doesn't exist yet - return default values
      return { success: true, launchDate: null, announcementSent: false }
    }

    // Query with product_id if provided, otherwise get first one (for backward compatibility)
    const query = productId 
      ? sql`SELECT * FROM platform_launch_settings WHERE product_id = ${productId} LIMIT 1`
      : sql`SELECT * FROM platform_launch_settings LIMIT 1`

    const [settings] = await query as Array<{
      id: number
      product_id: number
      launch_date: Date | null
      launch_announcement_sent: boolean
      announcement_sent_at: Date | null
      created_at: Date
      updated_at: Date
    }>

    if (!settings) {
      // Initialize if doesn't exist (only if productId is provided)
      if (productId) {
        try {
          await sql`
            INSERT INTO platform_launch_settings (product_id, launch_date, launch_announcement_sent)
            VALUES (${productId}, NULL, false)
          `
        } catch (insertError: any) {
          // Ignore insert errors (might be constraint issue)
          console.log("[Validation] Could not insert default launch settings:", insertError.message)
        }
      }
      return { success: true, launchDate: null, announcementSent: false }
    }

    return {
      success: true,
      launchDate: settings.launch_date,
      announcementSent: settings.launch_announcement_sent,
      announcementSentAt: settings.announcement_sent_at,
    }
  } catch (error: any) {
    // If table doesn't exist, return default values instead of error
    if (error.message?.includes('does not exist') || error.code === '42P01') {
      return { success: true, launchDate: null, announcementSent: false }
    }
    console.error("[Validation] Error getting launch date:", error)
    return { error: `Failed to get launch date: ${error.message}` }
  }
}

// Set launch date (product-scoped)
export async function setLaunchDate(formData: FormData) {
  const user = await getCurrentUser()
  if (!user) {
    return { error: "Unauthorized" }
  }

  const productIdStr = formData.get("product_id") as string
  const productId = productIdStr ? parseInt(productIdStr) : null

  // If productId is provided, verify access
  if (productId && !user.is_system_super_user) {
    const accessCheck = await checkProductAccess(productId)
    if (!accessCheck.authorized) {
      return { error: accessCheck.error || "Unauthorized" }
    }
  }

  try {
    // Check if table exists
    const tableExists = await sql`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'platform_launch_settings'
      )
    ` as Array<{ exists: boolean }>

    if (!tableExists[0]?.exists) {
      return { error: "Launch settings table does not exist. Please run the database migration first." }
    }

    if (!productId) {
      return { error: "Product ID is required" }
    }

    const launchDate = formData.get("launch_date") as string
    const date = launchDate ? new Date(launchDate) : null

    await sql`
      INSERT INTO platform_launch_settings (product_id, launch_date, updated_at)
      VALUES (${productId}, ${date}, CURRENT_TIMESTAMP)
      ON CONFLICT (product_id) 
      DO UPDATE SET 
        launch_date = ${date},
        updated_at = CURRENT_TIMESTAMP
    `

    revalidatePath("/platform/validation")
    if (productId) {
      revalidatePath(`/dashboard/products/${productId}/validation`)
    }
    return { success: true }
  } catch (error: any) {
    console.error("[Validation] Error setting launch date:", error)
    return { error: `Failed to set launch date: ${error.message}` }
  }
}

// Send bulk launch announcement emails
export async function sendLaunchAnnouncements(productId: number) {
  const user = await getCurrentUser()
  if (!user) {
    return { error: "Unauthorized" }
  }

  // Verify product access if user is not system super user
  if (!user.is_system_super_user) {
    const accessCheck = await checkProductAccess(productId)
    if (!accessCheck.authorized) {
      return { error: accessCheck.error || "Unauthorized" }
    }
  }

  try {
    // Get launch date
    const [settings] = await sql`
      SELECT launch_date FROM platform_launch_settings WHERE id = 1
    ` as Array<{ launch_date: Date | null }>

    if (!settings || !settings.launch_date) {
      return { error: "Launch date must be set before sending announcements" }
    }

    // Get early launch list for this product
    const earlyLaunchList = await sql`
      SELECT 
        id,
        submitter_name,
        contact_email,
        organization_name,
        organization_size,
        product_id,
        location
      FROM early_launch_list
      WHERE contact_email IS NOT NULL AND contact_email != '' AND product_id = ${productId}
    ` as Array<{
      id: number
      submitter_name: string | null
      contact_email: string
      organization_name: string | null
      organization_size: string | null
      location: string | null
    }>

    if (earlyLaunchList.length === 0) {
      return { error: "No emails found in early launch list" }
    }

    // Import email service
    const { sendEmail } = await import("@/lib/email")
    const { format } = await import("date-fns")

    const launchDate = new Date(settings.launch_date)
    const formattedDate = format(launchDate, "EEEE, MMMM d, yyyy")
    const formattedTime = format(launchDate, "h:mm a")

    let successCount = 0
    let errorCount = 0
    const errors: string[] = []

    // Send emails
    for (const recipient of earlyLaunchList) {
      try {
        const recipientName = recipient.submitter_name || recipient.organization_name || "Friend"
        const organizationName = recipient.organization_name || "Your Organization"
        
        // Get product name for email
        const productResult = await sql`
          SELECT name FROM products WHERE id = ${productId} LIMIT 1
        ` as Array<{ name: string }>
        const productName = productResult[0]?.name || "Our Product"

        const emailHtml = `
          <!DOCTYPE html>
          <html>
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
            </head>
            <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f8fafc;">
              <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; padding: 40px 20px;">
                <div style="text-align: center; margin-bottom: 30px;">
                  <h1 style="color: #2563eb; margin: 0; font-size: 32px;">${productName} is Launching!</h1>
                </div>
                
                <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 8px; margin-bottom: 30px; text-align: center;">
                  <h2 style="color: #ffffff; margin: 0 0 10px 0; font-size: 24px;">We're Excited to Announce</h2>
                  <p style="color: #ffffff; margin: 0; font-size: 18px; font-weight: bold;">${formattedDate}</p>
                  <p style="color: #ffffff; margin: 5px 0 0 0; font-size: 16px;">${formattedTime}</p>
                </div>

                <p style="color: #334155; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
                  Hi ${recipientName},
                </p>

                <p style="color: #334155; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
                  Thank you for your interest in ${productName}! You expressed interest in being notified when we launch, and we're thrilled to let you know that <strong>${productName} is launching on ${formattedDate}</strong>.
                </p>

                <div style="background-color: #f1f5f9; padding: 20px; border-radius: 8px; margin: 30px 0;">
                  <h3 style="color: #1e293b; margin: 0 0 15px 0; font-size: 20px;">What to Expect:</h3>
                  <ul style="color: #475569; font-size: 16px; line-height: 1.8; margin: 0; padding-left: 20px;">
                    <li>Complete management solution for ${organizationName}</li>
                    <li>Comprehensive features tailored to your needs</li>
                    <li>Easy-to-use interface</li>
                    <li>Secure, cloud-based platform</li>
                  </ul>
                </div>

                <div style="text-align: center; margin: 40px 0;">
                  <a href="${process.env.NEXT_PUBLIC_APP_URL || 'https://churchmgt.com'}/signup" 
                     style="display: inline-block; background-color: #2563eb; color: #ffffff; padding: 14px 32px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 16px;">
                    Get Started on Launch Day
                  </a>
                </div>

                <p style="color: #334155; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
                  As an early supporter, you'll have priority access and we'll be here to help you get started. If you have any questions before launch, please don't hesitate to reach out.
                </p>

                <p style="color: #334155; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
                  We're grateful for your interest and can't wait to help ${organizationName} streamline its operations.
                </p>

                <p style="color: #334155; font-size: 16px; line-height: 1.6; margin-top: 30px;">
                  Best regards,<br>
                  <strong>The ${productName} Team</strong>
                </p>

                <div style="border-top: 1px solid #e2e8f0; margin-top: 40px; padding-top: 20px; text-align: center; color: #64748b; font-size: 12px;">
                  <p style="margin: 0;">This email was sent to ${recipient.contact_email} because you expressed interest in early access to ${productName}.</p>
                  <p style="margin: 5px 0 0 0;">© ${new Date().getFullYear()} ${productName}. All rights reserved.</p>
                </div>
              </div>
            </body>
          </html>
        `

        const emailText = `
${productName} is Launching!

Hi ${recipientName},

Thank you for your interest in ${productName}! You expressed interest in being notified when we launch, and we're thrilled to let you know that ${productName} is launching on ${formattedDate} at ${formattedTime}.

What to Expect:
- Complete management solution for ${organizationName}
- Comprehensive features tailored to your needs
- Easy-to-use interface
- Secure, cloud-based platform

Get started on launch day: ${process.env.NEXT_PUBLIC_APP_URL || 'https://nuvalidator.com'}/signup

As an early supporter, you'll have priority access and we'll be here to help you get started.

Best regards,
The ${productName} Team
        `

        const result = await sendEmail({
          to: recipient.contact_email,
          subject: `${productName} is Launching on ${formattedDate}!`,
          text: emailText,
          html: emailHtml,
        })

        if (result.success) {
          successCount++
        } else {
          errorCount++
          errors.push(`${recipient.contact_email}: ${result.error}`)
        }
      } catch (error: any) {
        errorCount++
        errors.push(`${recipient.contact_email}: ${error.message}`)
        console.error(`[Validation] Error sending email to ${recipient.contact_email}:`, error)
      }
    }

    // Mark announcement as sent if all emails succeeded
    if (errorCount === 0) {
      await sql`
        UPDATE platform_launch_settings
        SET 
          launch_announcement_sent = true,
          announcement_sent_at = CURRENT_TIMESTAMP,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = 1
      `
    }

    revalidatePath("/platform/validation")
    
    return {
      success: true,
      sent: successCount,
      failed: errorCount,
      total: earlyLaunchList.length,
      errors: errors.length > 0 ? errors : undefined,
    }
  } catch (error: any) {
    console.error("[Validation] Error sending launch announcements:", error)
    return { error: `Failed to send announcements: ${error.message}` }
  }
}

// Get validation analytics data
export async function getValidationAnalytics(productId: number) {
  const user = await getCurrentUser()
  if (!user) {
    return { error: "Unauthorized" }
  }

  // Verify product access if user is not system super user
  if (!user.is_system_super_user) {
    const accessCheck = await checkProductAccess(productId)
    if (!accessCheck.authorized) {
      return { error: accessCheck.error || "Unauthorized" }
    }
  }

  try {
    // Get interview statistics
    const interviewStats = await sql`
      SELECT 
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE status = 'completed') as completed,
        COUNT(*) FILTER (WHERE status = 'scheduled') as scheduled,
        COUNT(*) FILTER (WHERE status = 'cancelled') as cancelled,
        COUNT(*) FILTER (WHERE commitment_level = 'high') as high_commitment,
        COUNT(*) FILTER (WHERE commitment_level = 'medium') as medium_commitment,
        COUNT(*) FILTER (WHERE commitment_level = 'low') as low_commitment,
        AVG(validation_score) FILTER (WHERE validation_score IS NOT NULL) as avg_score,
        COUNT(*) FILTER (WHERE interview_type = 'one_on_one') as one_on_one,
        COUNT(*) FILTER (WHERE interview_type = 'online_form') as online_form
      FROM customer_interviews
      WHERE product_id = ${productId}
    ` as Array<{
      total: number
      completed: number
      scheduled: number
      cancelled: number
      high_commitment: number
      medium_commitment: number
      low_commitment: number
      avg_score: number | null
      one_on_one: number
      online_form: number
    }>

    // Get role distribution - combine interviews and form submissions
    const interviewRoles = await sql`
      SELECT 
        interviewee_role as role,
        COUNT(*) as count
      FROM customer_interviews
      WHERE interviewee_role IS NOT NULL AND product_id = ${productId}
      GROUP BY interviewee_role
    ` as Array<{ role: string; count: number }>

    // Get roles from form submissions - use form_type as role, and also include submitter_role if available
    const formRolesByType = await sql`
      SELECT 
        form_type as role,
        COUNT(*) as count
      FROM online_form_submissions
      WHERE form_type IS NOT NULL AND product_id = ${productId}
      GROUP BY form_type
    ` as Array<{ role: string; count: number }>

    const formRolesBySubmitter = await sql`
      SELECT 
        submitter_role as role,
        COUNT(*) as count
      FROM online_form_submissions
      WHERE submitter_role IS NOT NULL AND submitter_role != '' AND product_id = ${productId}
      GROUP BY submitter_role
    ` as Array<{ role: string; count: number }>

    // Combine both form role sources
    const formRoles = [...formRolesByType, ...formRolesBySubmitter]

    // Combine role distributions
    // Normalize role names to ensure consistency
    const normalizeRole = (role: string | null): string | null => {
      if (!role) return null
      const normalized = role.toLowerCase().trim()
      // Map common variations
      if (normalized === 'pastor' || normalized === 'church leader' || normalized === 'senior pastor') return 'pastor'
      if (normalized === 'administrator' || normalized === 'church administrator' || normalized === 'admin') return 'administrator'
      if (normalized === 'treasurer' || normalized === 'finance manager' || normalized === 'financial manager') return 'treasurer'
      if (normalized === 'board member' || normalized === 'board_member') return 'board_member'
      return normalized
    }

    const roleCounts: Record<string, number> = {}
    
    // Add interview roles
    interviewRoles.forEach(r => {
      const normalized = normalizeRole(r.role)
      if (normalized) {
        roleCounts[normalized] = (roleCounts[normalized] || 0) + Number(r.count)
      }
    })
    
    // Add form roles
    formRoles.forEach(r => {
      const normalized = normalizeRole(r.role)
      if (normalized) {
        roleCounts[normalized] = (roleCounts[normalized] || 0) + Number(r.count)
      }
    })

    const roleDistribution = Object.entries(roleCounts)
      .map(([role, count]) => ({ interviewee_role: role, count: Number(count) }))
      .sort((a, b) => b.count - a.count)

    // Get organization size distribution - combine interviews and form submissions
    const interviewOrgSizes = await sql`
      SELECT 
        organization_size,
        COUNT(*) as count
      FROM customer_interviews
      WHERE organization_size IS NOT NULL AND product_id = ${productId}
      GROUP BY organization_size
    ` as Array<{ organization_size: string; count: number }>

    const formOrgSizes = await sql`
      SELECT 
        organization_size,
        COUNT(*) as count
      FROM online_form_submissions
      WHERE organization_size IS NOT NULL AND product_id = ${productId}
      GROUP BY organization_size
    ` as Array<{ organization_size: string; count: number }>

    // Combine organization size distributions
    const orgSizeCounts: Record<string, number> = {}
    interviewOrgSizes.forEach(c => {
      orgSizeCounts[c.organization_size] = (orgSizeCounts[c.organization_size] || 0) + c.count
    })
    formOrgSizes.forEach(c => {
      orgSizeCounts[c.organization_size] = (orgSizeCounts[c.organization_size] || 0) + c.count
    })

    const organizationSizeDistribution = Object.entries(orgSizeCounts)
      .map(([organization_size, count]) => ({ organization_size, count }))
      .sort((a, b) => {
        const order: Record<string, number> = {
          '<50': 1,
          '50-100': 2,
          '100-250': 3,
          '250-500': 4,
          '500+': 5
        }
        return (order[a.organization_size] || 999) - (order[b.organization_size] || 999)
      })

    // Get form submission statistics
    const formStats = await sql`
      SELECT 
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE form_type = 'pastor') as pastor,
        COUNT(*) FILTER (WHERE form_type = 'administrator') as administrator,
        COUNT(*) FILTER (WHERE form_type = 'treasurer') as treasurer,
        COUNT(*) FILTER (WHERE early_launch_interest = true) as early_launch,
        COUNT(*) FILTER (WHERE status = 'submitted') as submitted,
        COUNT(*) FILTER (WHERE status = 'reviewed') as reviewed
      FROM online_form_submissions
      WHERE product_id = ${productId}
    ` as Array<{
      total: number
      pastor: number
      administrator: number
      treasurer: number
      early_launch: number
      submitted: number
      reviewed: number
    }>

    // Get pain points from interviews
    // Count distinct interviews per pain point (frequency = number of interviews that mentioned it)
    const interviewPainPoints = await sql`
      SELECT 
        ipp.pain_point_description,
        COUNT(DISTINCT ipp.interview_id) as frequency,
        AVG(CASE 
          WHEN ipp.impact = 'critical' THEN 4
          WHEN ipp.impact = 'high' THEN 3
          WHEN ipp.impact = 'medium' THEN 2
          WHEN ipp.impact = 'low' THEN 1
          ELSE 0
        END) as avg_severity
      FROM interview_pain_points ipp
      JOIN customer_interviews ci ON ipp.interview_id = ci.id
      WHERE ci.product_id = ${productId}
      GROUP BY ipp.pain_point_description
    ` as Array<{ pain_point_description: string; frequency: number; avg_severity: number }>

    // Get pain points from form submissions
    const formSubmissions = await sql`
      SELECT responses
      FROM online_form_submissions
      WHERE responses IS NOT NULL AND product_id = ${productId}
    ` as Array<{ responses: Record<string, any> }>

    // Extract and combine pain points from form submissions
    // Count each respondent only once per pain point (frequency = number of respondents who mentioned it)
    const formPainPointsCount: Record<string, { frequency: number; severity: number }> = {}
    
    formSubmissions.forEach((submission) => {
      const responses = submission.responses
      const mentionedPoints = new Set<string>() // Track unique points per submission
      
      // Financial pain points
      if (responses.financial_pain_points && Array.isArray(responses.financial_pain_points)) {
        responses.financial_pain_points.forEach((point: string) => {
          if (point && point !== "Other") {
            mentionedPoints.add(point)
          }
        })
      }
      
      // Member tracking challenges
      if (responses.member_tracking_challenges && Array.isArray(responses.member_tracking_challenges)) {
        responses.member_tracking_challenges.forEach((point: string) => {
          if (point && point !== "Other") {
            mentionedPoints.add(point)
          }
        })
      }
      
      // Attendance tracking challenges
      if (responses.attendance_tracking_challenges && Array.isArray(responses.attendance_tracking_challenges)) {
        responses.attendance_tracking_challenges.forEach((point: string) => {
          if (point && point !== "Other") {
            mentionedPoints.add(point)
          }
        })
      }
      
      // Reporting challenges
      if (responses.reporting_challenges && Array.isArray(responses.reporting_challenges)) {
        responses.reporting_challenges.forEach((point: string) => {
          if (point && point !== "Other") {
            mentionedPoints.add(point)
          }
        })
      }
      
      // Count each unique point once per submission (one respondent = one mention)
      mentionedPoints.forEach((point) => {
        if (!formPainPointsCount[point]) {
          formPainPointsCount[point] = { frequency: 0, severity: 0 }
        }
        formPainPointsCount[point].frequency++ // One respondent mentioned this
        formPainPointsCount[point].severity += 2 // Default medium severity for form submissions
      })
    })

    // Combine interview and form pain points
    const combinedPainPoints: Record<string, { frequency: number; totalSeverity: number; count: number }> = {}
    
    // Add interview pain points
    interviewPainPoints.forEach(pp => {
      combinedPainPoints[pp.pain_point_description] = {
        frequency: pp.frequency,
        totalSeverity: pp.avg_severity * pp.frequency,
        count: pp.frequency
      }
    })
    
    // Add form pain points
    Object.entries(formPainPointsCount).forEach(([point, data]) => {
      if (combinedPainPoints[point]) {
        combinedPainPoints[point].frequency += data.frequency
        combinedPainPoints[point].totalSeverity += data.severity
        combinedPainPoints[point].count += data.frequency
      } else {
        combinedPainPoints[point] = {
          frequency: data.frequency,
          totalSeverity: data.severity,
          count: data.frequency
        }
      }
    })
    
    // Convert to array and calculate average severity
    const painPointsFrequency = Object.entries(combinedPainPoints)
      .map(([pain_point_description, data]) => ({
        pain_point_description,
        frequency: data.frequency,
        avg_severity: data.count > 0 ? data.totalSeverity / data.count : 0
      }))
      .sort((a, b) => {
        if (b.frequency !== a.frequency) {
          return b.frequency - a.frequency
        }
        return b.avg_severity - a.avg_severity
      })
      .slice(0, 10)

    // Get solutions from interviews
    // Count distinct interviews per tool (frequency = number of interviews that mentioned it)
    const interviewSolutions = await sql`
      SELECT 
        ics.tool_name,
        ics.solution_type,
        COUNT(DISTINCT ics.interview_id) as frequency
      FROM interview_current_solutions ics
      JOIN customer_interviews ci ON ics.interview_id = ci.id
      WHERE ics.tool_name IS NOT NULL AND ci.product_id = ${productId}
      GROUP BY ics.tool_name, ics.solution_type
    ` as Array<{ tool_name: string; solution_type: string; frequency: number }>

    // Extract solutions from form submissions
    // Track tool-type combinations separately to avoid double counting
    // Key format: "tool|type" to track which respondents use a tool for which purpose
    const formSolutions: Record<string, { count: number; types: Set<string> }> = {}
    
    formSubmissions.forEach((submission) => {
      const responses = submission.responses
      // Track tool-type combinations per submission
      const toolTypeCombos = new Map<string, Set<string>>() // tool -> Set of types this respondent uses it for
      
      // Financial tools
      if (responses.current_financial_tools && Array.isArray(responses.current_financial_tools)) {
        responses.current_financial_tools.forEach((tool: string) => {
          if (tool && tool !== "Other") {
            if (!toolTypeCombos.has(tool)) {
              toolTypeCombos.set(tool, new Set())
            }
            toolTypeCombos.get(tool)!.add("financial_management")
          }
        })
      }
      
      // Member management tools
      if (responses.current_member_tools && Array.isArray(responses.current_member_tools)) {
        responses.current_member_tools.forEach((tool: string) => {
          if (tool && tool !== "Other") {
            if (!toolTypeCombos.has(tool)) {
              toolTypeCombos.set(tool, new Set())
            }
            toolTypeCombos.get(tool)!.add("member_management")
          }
        })
      }
      
      // Count each tool-type combination once per submission
      // If a respondent uses Excel for both financial and member management,
      // we count them separately for each type (Excel|financial = 1, Excel|member = 1)
      toolTypeCombos.forEach((types, tool) => {
        types.forEach((type) => {
          const key = `${tool}|${type}`
          if (!formSolutions[key]) {
            formSolutions[key] = { count: 0, types: new Set() }
          }
          formSolutions[key].count++ // One respondent uses this tool for this specific type
          formSolutions[key].types.add(type)
        })
      })
    })

    // Combine interview and form solutions
    const combinedSolutions: Record<string, { frequency: number; solution_type: string }> = {}
    
    // Add interview solutions
    interviewSolutions.forEach((sol) => {
      const key = `${sol.tool_name}|${sol.solution_type}`
      combinedSolutions[key] = {
        frequency: Number(sol.frequency) || 0,
        solution_type: sol.solution_type,
      }
    })
    
    // Add form solutions (already keyed by "tool|type")
    Object.entries(formSolutions).forEach(([toolTypeKey, data]) => {
      if (combinedSolutions[toolTypeKey]) {
        combinedSolutions[toolTypeKey].frequency += data.count
      } else {
        const [toolName, solutionType] = toolTypeKey.split("|")
        combinedSolutions[toolTypeKey] = {
          frequency: data.count,
          solution_type: solutionType,
        }
      }
    })

    // Convert to array and sort
    const solutionsFrequency = Object.entries(combinedSolutions)
      .map(([key, data]) => {
        const [tool_name] = key.split("|")
        return {
          tool_name,
          solution_type: data.solution_type,
          frequency: data.frequency,
        }
      })
      .sort((a, b) => b.frequency - a.frequency)
      .slice(0, 10)

    // Financial pain points count (for backward compatibility)
    const financialPainPointsCount: Record<string, number> = {}
    formSubmissions.forEach((submission) => {
      const responses = submission.responses
      if (responses.financial_pain_points && Array.isArray(responses.financial_pain_points)) {
        responses.financial_pain_points.forEach((point: string) => {
          if (point && point !== "Other") {
            financialPainPointsCount[point] = (financialPainPointsCount[point] || 0) + 1
          }
        })
      }
    })

    // Get monthly trends - combine submissions and interviews
    const sixMonthsAgo = new Date()
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5) // Last 6 months including current

    const monthlyTrends = await sql`
      WITH months AS (
        SELECT generate_series(
          date_trunc('month', ${sixMonthsAgo.toISOString()}::timestamp),
          date_trunc('month', CURRENT_TIMESTAMP),
          '1 month'::interval
        ) as month_start
      )
      SELECT
        m.month_start as month,
        COALESCE(COUNT(DISTINCT ofs.id), 0) as form_submissions_count,
        COALESCE(COUNT(DISTINCT ci.id), 0) as interviews_count,
        COALESCE(COUNT(DISTINCT ofs.id), 0) + COALESCE(COUNT(DISTINCT ci.id), 0) as total_count
      FROM months m
      LEFT JOIN online_form_submissions ofs ON date_trunc('month', ofs.created_at) = m.month_start AND ofs.product_id = ${productId}
      LEFT JOIN customer_interviews ci ON date_trunc('month', ci.created_at) = m.month_start AND ci.product_id = ${productId}
      GROUP BY m.month_start
      ORDER BY m.month_start ASC
    ` as Array<{ month: Date; form_submissions_count: number; interviews_count: number; total_count: number }>

    // For backward compatibility, create separate arrays
    const interviewTrends = monthlyTrends.map(t => ({
      month: t.month,
      count: t.interviews_count
    }))

    return {
      success: true,
      interviewStats: interviewStats[0] || null,
      roleDistribution,
      organizationSizeDistribution,
      formStats: formStats[0] || null,
      painPointsFrequency,
      solutionsFrequency,
      financialPainPointsCount,
      monthlyTrends,
      interviewTrends,
    }
  } catch (error: any) {
    console.error("[Validation] Error getting analytics:", error)
    return { error: `Failed to get analytics: ${error.message}` }
  }
}

export async function getEarlyLaunchList(productId: number) {
  const user = await getCurrentUser()
  if (!user) {
    return { error: "Unauthorized" }
  }

  // Verify product access if user is not system super user
  if (!user.is_system_super_user) {
    const accessCheck = await checkProductAccess(productId)
    if (!accessCheck.authorized) {
      return { error: accessCheck.error || "Unauthorized" }
    }
  }

  try {
    const list = await sql`
      SELECT 
        id,
        submitter_name,
        contact_email,
        submitter_role,
        organization_name,
        organization_size,
        product_id,
        location,
        form_type,
        created_at,
        status
      FROM early_launch_list
      WHERE product_id = ${productId}
      ORDER BY created_at DESC
    ` as Array<{
      id: number
      submitter_name: string | null
      contact_email: string | null
      submitter_role: string | null
  organization_name: string | null
  organization_size: ChurchSize | null
  product_id: number | null
      location: string | null
      form_type: string
      created_at: Date
      status: string
    }>

    return { success: true, list }
  } catch (error: any) {
    console.error("[Validation] Error getting early launch list:", error)
    return { error: `Failed to get early launch list: ${error.message}` }
  }
}

// Get validation insights/patterns
export async function getValidationInsights(productId: number) {
  const user = await getCurrentUser()
  if (!user) {
    return { error: "Unauthorized" }
  }

  // Verify product access if user is not system super user
  if (!user.is_system_super_user) {
    const accessCheck = await checkProductAccess(productId)
    if (!accessCheck.authorized) {
      return { error: accessCheck.error || "Unauthorized" }
    }
  }

  try {
    const insights = await sql`
      SELECT * FROM validation_insights
      WHERE product_id = ${productId}
      ORDER BY frequency DESC, updated_at DESC
    ` as Array<any>

    // Get pain point patterns from one-on-one interviews
    // Count distinct interviews per pain point (frequency = number of interviews that mentioned it)
    const interviewPainPoints = await sql`
      SELECT 
        ipp.pain_point_description,
        COUNT(DISTINCT ipp.interview_id) as frequency,
        AVG(CASE 
          WHEN ipp.impact = 'critical' THEN 4
          WHEN ipp.impact = 'high' THEN 3
          WHEN ipp.impact = 'medium' THEN 2
          WHEN ipp.impact = 'low' THEN 1
          ELSE 0
        END) as avg_severity
      FROM interview_pain_points ipp
      JOIN customer_interviews ci ON ipp.interview_id = ci.id
      WHERE ci.product_id = ${productId}
      GROUP BY ipp.pain_point_description
      HAVING COUNT(DISTINCT ipp.interview_id) > 0
    ` as Array<{ pain_point_description: string; frequency: number; avg_severity: number }>

    // Get pain points from online form submissions
    const formSubmissions = await sql`
      SELECT responses
      FROM online_form_submissions
      WHERE responses IS NOT NULL AND product_id = ${productId}
    ` as Array<{ responses: Record<string, any> }>

    // Extract pain points from form submissions
    // Count each respondent only once per pain point (frequency = number of respondents who mentioned it)
    const formPainPoints: Record<string, { count: number; sources: string[] }> = {}
    
    formSubmissions.forEach((submission) => {
      const responses = submission.responses
      const mentionedPoints = new Set<string>() // Track unique points per submission
      const pointSources = new Map<string, Set<string>>() // Track sources per point per submission
      
      // Financial pain points
      if (responses.financial_pain_points && Array.isArray(responses.financial_pain_points)) {
        responses.financial_pain_points.forEach((point: string) => {
          if (point && point !== "Other") {
            mentionedPoints.add(point)
            if (!pointSources.has(point)) {
              pointSources.set(point, new Set())
            }
            pointSources.get(point)!.add("financial")
          }
        })
      }
      
      // Member tracking challenges
      if (responses.member_tracking_challenges && Array.isArray(responses.member_tracking_challenges)) {
        responses.member_tracking_challenges.forEach((challenge: string) => {
          if (challenge && challenge !== "Other") {
            const key = `Member: ${challenge}`
            mentionedPoints.add(key)
            if (!pointSources.has(key)) {
              pointSources.set(key, new Set())
            }
            pointSources.get(key)!.add("member")
          }
        })
      }
      
      // Attendance tracking challenges
      if (responses.attendance_tracking_challenges && Array.isArray(responses.attendance_tracking_challenges)) {
        responses.attendance_tracking_challenges.forEach((challenge: string) => {
          if (challenge && challenge !== "Other") {
            const key = `Attendance: ${challenge}`
            mentionedPoints.add(key)
            if (!pointSources.has(key)) {
              pointSources.set(key, new Set())
            }
            pointSources.get(key)!.add("attendance")
          }
        })
      }
      
      // Reporting challenges
      if (responses.reporting_challenges && Array.isArray(responses.reporting_challenges)) {
        responses.reporting_challenges.forEach((challenge: string) => {
          if (challenge && challenge !== "Other") {
            const key = `Reporting: ${challenge}`
            mentionedPoints.add(key)
            if (!pointSources.has(key)) {
              pointSources.set(key, new Set())
            }
            pointSources.get(key)!.add("reporting")
          }
        })
      }
      
      // Count each unique point once per submission (one respondent = one mention)
      mentionedPoints.forEach((point) => {
        if (!formPainPoints[point]) {
          formPainPoints[point] = { count: 0, sources: [] }
        }
        formPainPoints[point].count++ // One respondent mentioned this
        // Add all sources this point came from
        const sources = pointSources.get(point)
        if (sources) {
          sources.forEach(source => {
            if (!formPainPoints[point].sources.includes(source)) {
              formPainPoints[point].sources.push(source)
            }
          })
        }
      })
    })

    // Combine interview and form pain points
    const combinedPainPoints: Record<string, { frequency: number; avg_severity: number }> = {}
    
    // Add interview pain points
    interviewPainPoints.forEach((pp) => {
      combinedPainPoints[pp.pain_point_description] = {
        frequency: pp.frequency,
        avg_severity: pp.avg_severity,
      }
    })
    
    // Add form pain points (merge if exists, otherwise add)
    Object.entries(formPainPoints).forEach(([description, data]) => {
      if (combinedPainPoints[description]) {
        combinedPainPoints[description].frequency += data.count
        // Keep existing severity or default to medium
        if (!combinedPainPoints[description].avg_severity) {
          combinedPainPoints[description].avg_severity = 2.5
        }
      } else {
        combinedPainPoints[description] = {
          frequency: data.count,
          avg_severity: 2.5, // Default to medium for form submissions
        }
      }
    })

    // Convert to array and sort
    const painPointPatterns = Object.entries(combinedPainPoints)
      .map(([pain_point_description, data]) => ({
        pain_point_description,
        frequency: data.frequency,
        avg_severity: data.avg_severity,
      }))
      .sort((a, b) => {
        // Sort by frequency first, then by severity
        if (b.frequency !== a.frequency) {
          return b.frequency - a.frequency
        }
        return b.avg_severity - a.avg_severity
      })
      .slice(0, 20)

    // Get current solutions from one-on-one interviews
    // Count distinct interviews per tool (frequency = number of interviews that mentioned it)
    const interviewSolutions = await sql`
      SELECT 
        ics.tool_name,
        ics.solution_type,
        COUNT(DISTINCT ics.interview_id) as frequency
      FROM interview_current_solutions ics
      JOIN customer_interviews ci ON ics.interview_id = ci.id
      WHERE ics.tool_name IS NOT NULL AND ci.product_id = ${productId}
      GROUP BY ics.tool_name, ics.solution_type
    ` as Array<{ tool_name: string; solution_type: string; frequency: number }>

    // Extract solutions from form submissions
    // Track tool-type combinations separately to avoid double counting
    // Key format: "tool|type" to track which respondents use a tool for which purpose
    const formSolutions: Record<string, { count: number; types: Set<string> }> = {}
    
    formSubmissions.forEach((submission) => {
      const responses = submission.responses
      // Track tool-type combinations per submission
      const toolTypeCombos = new Map<string, Set<string>>() // tool -> Set of types this respondent uses it for
      
      // Financial tools
      if (responses.current_financial_tools && Array.isArray(responses.current_financial_tools)) {
        responses.current_financial_tools.forEach((tool: string) => {
          if (tool && tool !== "Other") {
            if (!toolTypeCombos.has(tool)) {
              toolTypeCombos.set(tool, new Set())
            }
            toolTypeCombos.get(tool)!.add("financial_management")
          }
        })
      }
      
      // Member management tools
      if (responses.current_member_tools && Array.isArray(responses.current_member_tools)) {
        responses.current_member_tools.forEach((tool: string) => {
          if (tool && tool !== "Other") {
            if (!toolTypeCombos.has(tool)) {
              toolTypeCombos.set(tool, new Set())
            }
            toolTypeCombos.get(tool)!.add("member_management")
          }
        })
      }
      
      // Count each tool-type combination once per submission
      // If a respondent uses Excel for both financial and member management,
      // we count them separately for each type (Excel|financial = 1, Excel|member = 1)
      toolTypeCombos.forEach((types, tool) => {
        types.forEach((type) => {
          const key = `${tool}|${type}`
          if (!formSolutions[key]) {
            formSolutions[key] = { count: 0, types: new Set() }
          }
          formSolutions[key].count++ // One respondent uses this tool for this specific type
          formSolutions[key].types.add(type)
        })
      })
    })

    // Combine interview and form solutions
    const combinedSolutions: Record<string, { frequency: number; solution_type: string }> = {}
    
    // Add interview solutions
    interviewSolutions.forEach((sol) => {
      const key = `${sol.tool_name}|${sol.solution_type}`
      combinedSolutions[key] = {
        frequency: Number(sol.frequency) || 0,
        solution_type: sol.solution_type,
      }
    })
    
    // Add form solutions (already keyed by "tool|type")
    Object.entries(formSolutions).forEach(([toolTypeKey, data]) => {
      if (combinedSolutions[toolTypeKey]) {
        combinedSolutions[toolTypeKey].frequency += data.count
      } else {
        const [toolName, solutionType] = toolTypeKey.split("|")
        combinedSolutions[toolTypeKey] = {
          frequency: data.count,
          solution_type: solutionType,
        }
      }
    })

    // Convert to array and sort
    const solutionsAnalysis = Object.entries(combinedSolutions)
      .map(([key, data]) => {
        const [tool_name, solution_type] = key.split("|")
        return {
          tool_name,
          solution_type: data.solution_type,
          frequency: data.frequency,
        }
      })
      .sort((a, b) => b.frequency - a.frequency)
      .slice(0, 20)

    return {
      success: true,
      insights,
      painPointPatterns,
      solutionsAnalysis,
    }
  } catch (error: any) {
    console.error("[Validation] Error getting insights:", error)
    return { error: `Failed to get insights: ${error.message}` }
  }
}

