import { getCurrentUser } from "@/lib/auth"
import { listProducts } from "@/app/actions/products"
import { sql } from "@/lib/db"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Package, Plus, Users, FileText, TrendingUp, Eye, ArrowRight } from "lucide-react"
import Link from "next/link"
import { format } from "date-fns"
import { Badge } from "@/components/ui/badge"

export const dynamic = "force-dynamic"

interface ValidationStats {
  totalProducts: number
  totalInterviews: number
  totalSubmissions: number
  recentInterviews: number
  recentSubmissions: number
}

async function getValidationStats(tenantId: number): Promise<ValidationStats> {
  try {
    // Count products for this tenant
    const productsResult = await sql`
      SELECT COUNT(*) as count FROM products WHERE tenant_id = ${tenantId}
    ` as Array<{ count: number }>
    const totalProducts = Number(productsResult[0]?.count || 0)

    // Get product IDs for this tenant
    const productIdsResult = await sql`
      SELECT id FROM products WHERE tenant_id = ${tenantId}
    ` as Array<{ id: number }>
    const productIds = productIdsResult.map(p => p.id)

    if (productIds.length === 0) {
      return {
        totalProducts: 0,
        totalInterviews: 0,
        totalSubmissions: 0,
        recentInterviews: 0,
        recentSubmissions: 0,
      }
    }

    // Count interviews across all products
    const interviewsResult = await sql`
      SELECT COUNT(*) as count FROM customer_interviews 
      WHERE product_id = ANY(${productIds})
    ` as Array<{ count: number }>
    const totalInterviews = Number(interviewsResult[0]?.count || 0)

    // Count submissions across all products
    const submissionsResult = await sql`
      SELECT COUNT(*) as count FROM online_form_submissions 
      WHERE product_id = ANY(${productIds})
    ` as Array<{ count: number }>
    const totalSubmissions = Number(submissionsResult[0]?.count || 0)

    // Recent activity (last 7 days)
    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

    const recentInterviewsResult = await sql`
      SELECT COUNT(*) as count FROM customer_interviews 
      WHERE product_id = ANY(${productIds})
      AND created_at >= ${sevenDaysAgo.toISOString()}
    ` as Array<{ count: number }>
    const recentInterviews = Number(recentInterviewsResult[0]?.count || 0)

    const recentSubmissionsResult = await sql`
      SELECT COUNT(*) as count FROM online_form_submissions 
      WHERE product_id = ANY(${productIds})
      AND created_at >= ${sevenDaysAgo.toISOString()}
    ` as Array<{ count: number }>
    const recentSubmissions = Number(recentSubmissionsResult[0]?.count || 0)

    return {
      totalProducts,
      totalInterviews,
      totalSubmissions,
      recentInterviews,
      recentSubmissions,
    }
  } catch (error) {
    console.error("[Dashboard] Error getting validation stats:", error)
    return {
      totalProducts: 0,
      totalInterviews: 0,
      totalSubmissions: 0,
      recentInterviews: 0,
      recentSubmissions: 0,
    }
  }
}

export default async function DashboardPage() {
  const user = await getCurrentUser()
  if (!user) return null

  if (!user.tenant_id) {
    return <div>Error: No tenant assigned</div>
  }

  const [productsResult, stats] = await Promise.all([
    listProducts(),
    getValidationStats(user.tenant_id),
  ])

  const products = productsResult.success ? productsResult.products.slice(0, 6) : []

  return (
    <div className="space-y-8 pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">Welcome back, {user.full_name}</p>
        </div>
        <Link href="/dashboard/products/new">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            New Product
          </Button>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Products</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalProducts}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Active products for validation
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Interviews</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalInterviews}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.recentInterviews} in the last 7 days
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Form Submissions</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalSubmissions}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.recentSubmissions} in the last 7 days
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Validation Data</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalInterviews + stats.totalSubmissions}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Across all products
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Products Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold">Your Products</h2>
          <Link href="/dashboard/products">
            <Button variant="ghost">
              View All
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </div>

        {products.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-12">
                <Package className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No products yet</h3>
                <p className="text-muted-foreground mb-4">
                  Create your first product to start collecting validation data
                </p>
                <Link href="/dashboard/products/new">
                  <Button>
                    <Plus className="mr-2 h-4 w-4" />
                    Create Product
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <Card key={product.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-xl">{product.name}</CardTitle>
                      <CardDescription className="mt-1">{product.slug}</CardDescription>
                    </div>
                    <Badge
                      variant={
                        product.status === "active"
                          ? "default"
                          : product.status === "archived"
                          ? "secondary"
                          : "outline"
                      }
                    >
                      {product.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  {product.description && (
                    <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                      {product.description}
                    </p>
                  )}
                  <div className="text-xs text-muted-foreground mb-4">
                    Created {format(new Date(product.created_at), "MMM d, yyyy")}
                  </div>
                  <Link href={`/dashboard/products/${product.id}/validation`} className="w-full">
                    <Button variant="outline" size="sm" className="w-full">
                      <Eye className="mr-2 h-3 w-3" />
                      View Validation
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
