"use client"

import { useTheme } from "@/hooks/use-theme"
import { Header } from "@/components/layout/header"
import { HeroSection } from "@/components/sections/hero"
import { ProjectsSection } from "@/components/sections/projects"
import { SkillsSection } from "@/components/sections/skills"
import { ExperienceSection } from "@/components/sections/experience"
import { EventsSection } from "@/components/sections/events"
import { BlogSection } from "@/components/sections/blog"

export default function HomePage() {
  const { loading } = useTheme()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main>
        <HeroSection />
        <ProjectsSection />
        <SkillsSection />
        <ExperienceSection />
        <EventsSection />
        <BlogSection />
      </main>

      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-gray-400">© {new Date().getFullYear()} Portfolio. Built with Next.js and Supabase.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
