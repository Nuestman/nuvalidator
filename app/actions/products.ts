"use server"

import { sql } from "@/lib/db"
import { getCurrentUser } from "@/lib/auth"
import { revalidatePath } from "next/cache"

export interface Product {
  id: number
  name: string
  slug: string
  description: string | null
  status: "active" | "archived" | "draft"
  tenant_id: number | null
  created_by: number | null
  created_at: Date
  updated_at: Date
}

// Helper function to verify product ownership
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
    console.error("[Products] Error verifying ownership:", error)
    return false
  }
}

// Create a new product
export async function createProduct(formData: FormData) {
  const user = await getCurrentUser()
  if (!user) {
    return { error: "Unauthorized. Please log in." }
  }

  // For tenants: require tenant_id
  // For system super users: tenant_id can be provided in formData or will be null
  if (!user.is_system_super_user && !user.tenant_id) {
    return { error: "Unauthorized. No tenant assigned." }
  }

  const name = formData.get("name") as string
  const slug = formData.get("slug") as string
  const description = formData.get("description") as string | null
  const tenantIdParam = formData.get("tenant_id") as string | null
  
  // Determine tenant_id: system super users can specify, tenants use their own
  const tenantId = user.is_system_super_user 
    ? (tenantIdParam ? Number.parseInt(tenantIdParam) : null)
    : user.tenant_id

  // System super users creating products should specify a tenant_id
  if (user.is_system_super_user && !tenantId) {
    return { error: "Please specify a tenant for this product." }
  }

  if (!name || !slug) {
    return { error: "Name and slug are required" }
  }

  // Validate slug format (lowercase, alphanumeric, hyphens, underscores)
  const slugRegex = /^[a-z0-9_-]+$/
  if (!slugRegex.test(slug)) {
    return { error: "Slug must be lowercase alphanumeric with hyphens or underscores only" }
  }

  try {
    const result = await sql`
      INSERT INTO products (name, slug, description, created_by, tenant_id, status)
      VALUES (${name}, ${slug}, ${description}, ${user.id}, ${tenantId}, 'active')
      RETURNING *
    ` as Array<Product>

    if (result.length === 0) {
      return { error: "Failed to create product" }
    }

    // Revalidate both platform and dashboard routes
    revalidatePath("/platform/products")
    revalidatePath("/dashboard/products")
    return { success: true, product: result[0] }
  } catch (error: any) {
    if (error.message?.includes("unique") || error.message?.includes("duplicate")) {
      return { error: "A product with this name or slug already exists for your organization" }
    }
    console.error("[Products] Error creating product:", error)
    return { error: error.message || "Failed to create product" }
  }
}

// Get a product by ID
export async function getProduct(productId: number): Promise<{ success: true; product: Product } | { error: string }> {
  const user = await getCurrentUser()
  if (!user) {
    return { error: "Unauthorized" }
  }

  try {
    const result = await sql`
      SELECT * FROM products 
      WHERE id = ${productId}
    ` as Array<Product>

    if (result.length === 0) {
      return { error: "Product not found" }
    }

    const product = result[0]

    // Verify ownership: tenants can only see their own products, system super users can see all
    if (!user.is_system_super_user) {
      if (!user.tenant_id || product.tenant_id !== user.tenant_id) {
        return { error: "Product not found" }
      }
    }

    return { success: true, product }
  } catch (error: any) {
    console.error("[Products] Error fetching product:", error)
    return { error: "Failed to fetch product" }
  }
}

// Get a product by slug (public, for validation forms)
export async function getProductBySlug(slug: string): Promise<{ success: true; product: Product } | { error: string }> {
  try {
    const result = await sql`
      SELECT * FROM products 
      WHERE slug = ${slug} AND status = 'active'
    ` as Array<Product>

    if (result.length === 0) {
      return { error: "Product not found" }
    }

    return { success: true, product: result[0] }
  } catch (error: any) {
    console.error("[Products] Error fetching product by slug:", error)
    return { error: "Failed to fetch product" }
  }
}

// List all products
export async function listProducts(): Promise<{ success: true; products: Product[] } | { error: string }> {
  const user = await getCurrentUser()
  if (!user) {
    return { error: "Unauthorized" }
  }

  try {
    let products: Product[]

    if (user.is_system_super_user) {
      // System super users see all products from all tenants
      products = await sql`
        SELECT * FROM products 
        ORDER BY created_at DESC
      ` as Array<Product>
    } else {
      // Tenants see only their own products
      if (!user.tenant_id) {
        return { error: "No tenant assigned" }
      }
      
      products = await sql`
        SELECT * FROM products 
        WHERE tenant_id = ${user.tenant_id}
        ORDER BY created_at DESC
      ` as Array<Product>
    }

    return { success: true, products }
  } catch (error: any) {
    console.error("[Products] Error listing products:", error)
    return { error: "Failed to list products" }
  }
}

// Update a product
export async function updateProduct(
  productId: number,
  formData: FormData
): Promise<{ success: true } | { error: string }> {
  const user = await getCurrentUser()
  if (!user) {
    return { error: "Unauthorized" }
  }

  // Verify ownership
  if (!user.is_system_super_user) {
    if (!user.tenant_id) {
      return { error: "No tenant assigned" }
    }
    
    const ownsProduct = await verifyProductOwnership(productId, user.tenant_id)
    if (!ownsProduct) {
      return { error: "Product not found" }
    }
  }

  const name = formData.get("name") as string
  const slug = formData.get("slug") as string
  const description = formData.get("description") as string | null
  const status = formData.get("status") as "active" | "archived" | "draft" | null

  if (!name || !slug) {
    return { error: "Name and slug are required" }
  }

  // Validate slug format
  const slugRegex = /^[a-z0-9_-]+$/
  if (!slugRegex.test(slug)) {
    return { error: "Slug must be lowercase alphanumeric with hyphens or underscores only" }
  }

  try {
    const result = await sql`
      UPDATE products 
      SET name = ${name},
          slug = ${slug},
          description = ${description},
          status = ${status || "active"},
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ${productId}
      RETURNING *
    ` as Array<Product>

    if (result.length === 0) {
      return { error: "Product not found" }
    }

    revalidatePath("/platform/products")
    revalidatePath(`/platform/products/${productId}`)
    revalidatePath("/dashboard/products")
    revalidatePath(`/dashboard/products/${productId}`)
    return { success: true }
  } catch (error: any) {
    if (error.message?.includes("unique") || error.message?.includes("duplicate")) {
      return { error: "A product with this name or slug already exists for your organization" }
    }
    console.error("[Products] Error updating product:", error)
    return { error: error.message || "Failed to update product" }
  }
}

// Delete a product (soft delete by archiving)
export async function deleteProduct(productId: number): Promise<{ success: true } | { error: string }> {
  const user = await getCurrentUser()
  if (!user) {
    return { error: "Unauthorized" }
  }

  // Verify ownership
  if (!user.is_system_super_user) {
    if (!user.tenant_id) {
      return { error: "No tenant assigned" }
    }
    
    const ownsProduct = await verifyProductOwnership(productId, user.tenant_id)
    if (!ownsProduct) {
      return { error: "Product not found" }
    }
  }

  try {
    // Check if product has validation data
    const interviewCount = await sql`
      SELECT COUNT(*) as count FROM customer_interviews WHERE product_id = ${productId}
    ` as Array<{ count: number }>

    const submissionCount = await sql`
      SELECT COUNT(*) as count FROM online_form_submissions WHERE product_id = ${productId}
    ` as Array<{ count: number }>

    const totalCount = (interviewCount[0]?.count || 0) + (submissionCount[0]?.count || 0)

    if (totalCount > 0) {
      // Archive instead of delete if there's data
      await sql`
        UPDATE products 
        SET status = 'archived', updated_at = CURRENT_TIMESTAMP
        WHERE id = ${productId}
      `
    } else {
      // Hard delete if no data
      await sql`
        DELETE FROM products WHERE id = ${productId}
      `
    }

    revalidatePath("/platform/products")
    revalidatePath("/dashboard/products")
    return { success: true }
  } catch (error: any) {
    console.error("[Products] Error deleting product:", error)
    return { error: error.message || "Failed to delete product" }
  }
}

