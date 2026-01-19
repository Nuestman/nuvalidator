import { getProduct, updateProduct } from "@/app/actions/products"
import { redirect, notFound } from "next/navigation"
import { ProductForm } from "@/components/products/product-form"

export const dynamic = "force-dynamic"

export default async function EditProductPage({ params }: { params: { id: string } }) {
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

  async function handleSubmit(formData: FormData) {
    "use server"
    const result = await updateProduct(productId, formData)
    if ("success" in result && result.success) {
      redirect(`/platform/products/${productId}`)
    }
    return result
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Edit Product</h1>
        <p className="text-muted-foreground">Update product information</p>
      </div>
      <ProductForm
        onSubmit={handleSubmit}
        initialData={{
          name: product.name,
          slug: product.slug,
          description: product.description || undefined,
          status: product.status,
        }}
      />
    </div>
  )
}

