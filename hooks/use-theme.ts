"use client"

import { useEffect, useState } from "react"
import { supabase, type ThemeSettings } from "@/lib/supabase"

export function useTheme() {
  const [theme, setTheme] = useState<ThemeSettings | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchTheme()
  }, [])

  const fetchTheme = async () => {
    try {
      const { data, error } = await supabase
        .from("theme_settings")
        .select("*")
        .order("updated_at", { ascending: false })
        .limit(1)
        .single()

      if (error && error.code !== "PGRST116") {
        console.error("Error fetching theme:", error)
        return
      }

      if (data) {
        setTheme(data)
        applyTheme(data)
      } else {
        // Use default theme
        const defaultTheme = {
          primary_color: "#3b82f6",
          accent_color: "#10b981",
          font_family: "Inter",
        }
        applyTheme(defaultTheme)
      }
    } catch (error) {
      console.error("Error fetching theme:", error)
    } finally {
      setLoading(false)
    }
  }

  const applyTheme = (themeData: Partial<ThemeSettings>) => {
    const root = document.documentElement

    if (themeData.primary_color) {
      root.style.setProperty("--primary-color", themeData.primary_color)
      // Also set CSS custom properties for Tailwind
      root.style.setProperty("--color-primary", themeData.primary_color)
      root.style.setProperty("--tw-color-primary", themeData.primary_color)
    }

    if (themeData.accent_color) {
      root.style.setProperty("--accent-color", themeData.accent_color)
      // Also set CSS custom properties for Tailwind
      root.style.setProperty("--color-accent", themeData.accent_color)
      root.style.setProperty("--tw-color-accent", themeData.accent_color)
    }

    if (themeData.font_family) {
      root.style.setProperty("--font-family", themeData.font_family)
      // Apply font family to body
      document.body.style.fontFamily = `${themeData.font_family}, system-ui, sans-serif`
    }

    // Force a repaint to ensure styles are applied
    document.body.offsetHeight
  }

  const updateTheme = async (updates: Partial<ThemeSettings>) => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) return

      // First, delete any existing theme settings for this user
      await supabase.from("theme_settings").delete().eq("user_id", user.id)

      // Then insert the new theme settings
      const { data, error } = await supabase
        .from("theme_settings")
        .insert({
          user_id: user.id,
          primary_color: updates.primary_color || "#3b82f6",
          accent_color: updates.accent_color || "#10b981",
          font_family: updates.font_family || "Inter",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .select()
        .single()

      if (error) throw error

      setTheme(data)
      applyTheme(updates)

      // Trigger a re-render of components that use theme colors
      window.dispatchEvent(new CustomEvent("themeChanged", { detail: updates }))
    } catch (error) {
      console.error("Error updating theme:", error)
      throw error
    }
  }

  return {
    theme,
    loading,
    updateTheme,
    applyTheme,
    refetchTheme: fetchTheme,
  }
}
