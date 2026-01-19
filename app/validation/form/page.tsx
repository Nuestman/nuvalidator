import { redirect } from "next/navigation"

export const dynamic = 'force-dynamic'

// Redirect /validation/form to /validation for cleaner URL
export default function ValidationFormPage() {
  redirect("/validation")
}

