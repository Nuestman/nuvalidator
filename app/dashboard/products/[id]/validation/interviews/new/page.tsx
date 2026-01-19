import { getProduct } from "@/app/actions/products"
import { notFound, redirect } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { CreateInterviewForm } from "@/components/validation/create-interview-form"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"

export const dynamic = 'force-dynamic'

export default async function NewInterviewPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params
  const productId = parseInt(resolvedParams.id)
  
  if (isNaN(productId)) {
    notFound()
  }

  const productResult = await getProduct(productId)

  if ("error" in productResult) {
    if (productResult.error === "Unauthorized") {
      redirect("/login")
    }
    notFound()
  }

  const { product } = productResult

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href={`/dashboard/products/${product.id}/validation`}>
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold">New Customer Interview</h1>
          <p className="text-muted-foreground mt-1">
            Record a one-on-one interview with a customer or stakeholder
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Interview Details</CardTitle>
          <CardDescription>
            Fill in the details from your customer interview for {product.name}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CreateInterviewForm productId={product.id} />
        </CardContent>
      </Card>
    </div>
  )
}
