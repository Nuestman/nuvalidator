import { getProduct } from "@/app/actions/products"
import { redirect, notFound } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Edit, ArrowLeft, ExternalLink } from "lucide-react"
import { format } from "date-fns"

export const dynamic = "force-dynamic"

export default async function ProductDetailPage({ params }: { params: { id: string } }) {
  const productId = parseInt(params.id)
  if (isNaN(productId)) {
    notFound()
  }

  const result = await getProduct(productId)

  if ("error" in result) {
    if (result.error === "Unauthorized") {
      redirect("/login")
    }
    notFound()
  }

  const { product } = result

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/platform/products">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold">{product.name}</h1>
            <p className="text-muted-foreground">{product.slug}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Link href={`/platform/products/${product.id}/edit`}>
            <Button variant="outline">
              <Edit className="mr-2 h-4 w-4" />
              Edit
            </Button>
          </Link>
          <Link href={`/platform/products/${product.id}/validation`}>
            <Button>
              <ExternalLink className="mr-2 h-4 w-4" />
              View Validation
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Product Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Name</p>
              <p className="text-lg">{product.name}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Slug</p>
              <p className="text-lg font-mono">{product.slug}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Status</p>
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
            {product.description && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Description</p>
                <p className="text-sm">{product.description}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Metadata</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Created</p>
              <p className="text-sm">{format(new Date(product.created_at), "PPpp")}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Last Updated</p>
              <p className="text-sm">{format(new Date(product.updated_at), "PPpp")}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Public Form URL</p>
              <Link
                href={`/validation/${product.slug}`}
                target="_blank"
                className="text-sm text-primary hover:underline"
              >
                /validation/{product.slug}
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

