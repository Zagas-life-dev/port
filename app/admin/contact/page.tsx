"use client"

import { ContactManager } from "@/components/admin/contact-manager"
import { useAuth } from "@/hooks/use-auth"
import { AuthForm } from "@/components/admin/auth-form"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function AdminContactPage() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (!user) {
    return <AuthForm />
  }

  return (
    <div>
      <Link href="/admin">
        <Button variant="outline" className="mb-4">
          &larr; Back to Admin
        </Button>
      </Link>
      <ContactManager />
    </div>
  )
}
