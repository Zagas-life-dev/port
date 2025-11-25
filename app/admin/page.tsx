"use client"

import { useAuth } from "@/hooks/use-auth"
import { AuthForm } from "@/components/admin/auth-form"
import { AdminDashboard } from "@/components/admin/dashboard"

export default function AdminPage() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return user ? <AdminDashboard /> : <AuthForm />
}
