import { getProductBySlug } from "@/app/actions/products"
import { notFound } from "next/navigation"
import { OnlineInterviewForm } from "@/components/validation/online-interview-form"

export const dynamic = "force-dynamic"

export default async function ValidationFormPage({ params }: { params: Promise<{ productSlug: string }> }) {
  const resolvedParams = await params
  const result = await getProductBySlug(resolvedParams.productSlug)

  if ("error" in result) {
    notFound()
  }

  const { product } = result

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="mb-8 text-center">
          <h1 className="text-4xl font-bold mb-2">Customer Validation Form</h1>
          <p className="text-xl text-muted-foreground mb-4">{product.name}</p>
          <p className="text-muted-foreground">
            Help us understand your needs and challenges. Your feedback is invaluable.
          </p>
        </div>
        <OnlineInterviewForm productId={product.id} productName={product.name} />
      </div>
    </div>
  )
}

