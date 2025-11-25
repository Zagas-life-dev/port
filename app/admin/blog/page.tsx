"use client"

import { useAuth } from "@/hooks/use-auth"
import { AuthForm } from "@/components/admin/auth-form"
import BlogManager from "@/components/admin/blog-manager"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function AdminBlogPage() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return user ? (
    <div>
      <Link href="/admin">
        <Button variant="outline" className="mb-4">&larr; Back to Admin</Button>
      </Link>
      <BlogManager />
    </div>
  ) : <AuthForm />
}
