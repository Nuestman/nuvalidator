import { createProduct } from "@/app/actions/products"
import { redirect } from "next/navigation"
import { ProductForm } from "@/components/products/product-form"

export const dynamic = "force-dynamic"

export default async function NewProductPage() {
  async function handleSubmit(formData: FormData) {
    "use server"
    const result = await createProduct(formData)
    if ("success" in result && result.success) {
      redirect(`/dashboard/products/${result.product.id}`)
    }
    return result
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">New Product</h1>
        <p className="text-muted-foreground">Create a new product for validation</p>
      </div>
      <ProductForm onSubmit={handleSubmit} />
    </div>
  )
}
