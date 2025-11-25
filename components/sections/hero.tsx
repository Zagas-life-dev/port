"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import { Github, Linkedin, Mail, MapPin } from "lucide-react"
import { Button } from "@/components/ui/button"
import { supabase, type Profile } from "@/lib/supabase"

export function HeroSection() {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchProfile()
  }, [])

  const fetchProfile = async () => {
    try {
      const { data, error } = await supabase.from("profiles").select("*").limit(1).single()

      if (error && error.code !== "PGRST116") {
        console.error("Error fetching profile:", error)
        return
      }

      setProfile(data)
    } catch (error) {
      console.error("Error fetching profile:", error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <section className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-custom shadow-lg"></div>
      </section>
    )
  }

  if (!profile) {
    return (
      <section className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Welcome</h1>
          <p className="text-xl text-gray-600">Portfolio content coming soon...</p>
        </div>
      </section>
    )
  }

  const socialLinks = profile.social_links || {}

  return (
    <section className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="text-center lg:text-left">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 mb-6">
              Hi, I'm <span className="text-primary-custom">{profile.name}</span>
            </h1>

            {profile.title && <h2 className="text-xl sm:text-2xl text-gray-600 mb-6">{profile.title}</h2>}

            {profile.bio && <p className="text-lg text-gray-700 mb-8 leading-relaxed">{profile.bio}</p>}

            {profile.location && (
              <div className="flex items-center justify-center lg:justify-start mb-8">
                <MapPin className="h-5 w-5 text-gray-500 mr-2" />
                <span className="text-gray-600">{profile.location}</span>
              </div>
            )}

            <div className="flex items-center justify-center lg:justify-start space-x-4 mb-8">
              {socialLinks.github && (
                <Button
                  variant="outline"
                  size="sm"
                  asChild
                  className="border-primary-custom hover:bg-primary-custom hover:text-white"
                >
                  <a href={socialLinks.github} target="_blank" rel="noopener noreferrer">
                    <Github className="h-4 w-4 mr-2" />
                    GitHub
                  </a>
                </Button>
              )}

              {socialLinks.linkedin && (
                <Button
                  variant="outline"
                  size="sm"
                  asChild
                  className="border-primary-custom hover:bg-primary-custom hover:text-white"
                >
                  <a href={socialLinks.linkedin} target="_blank" rel="noopener noreferrer">
                    <Linkedin className="h-4 w-4 mr-2" />
                    LinkedIn
                  </a>
                </Button>
              )}

              {profile.email && (
                <Button
                  variant="outline"
                  size="sm"
                  asChild
                  className="border-primary-custom hover:bg-primary-custom hover:text-white"
                >
                  <a href={`mailto:${profile.email}`}>
                    <Mail className="h-4 w-4 mr-2" />
                    Email
                  </a>
                </Button>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
              <Button size="lg" asChild className="bg-primary-custom hover:bg-primary-custom/90">
                <a href="#projects">View My Work</a>
              </Button>
              <Button
                variant="outline"
                size="lg"
                asChild
                className="border-accent-custom text-accent-custom hover:bg-accent-custom hover:text-white"
              >
                <a href="#contact">Get In Touch</a>
              </Button>
            </div>
          </div>

          <div className="flex justify-center lg:justify-end">
            <div className="relative">
              <div className="w-80 h-80 rounded-full overflow-hidden border-8 border-white shadow-2xl">
                {profile.profile_photo ? (
                  <Image
                    src={profile.profile_photo || "/placeholder.svg"}
                    alt={profile.name}
                    width={320}
                    height={320}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-primary-custom to-accent-custom flex items-center justify-center">
                    <span className="text-6xl font-bold text-white">{profile.name.charAt(0)}</span>
                  </div>
                )}
              </div>
              <div className="absolute -bottom-4 -right-4 w-24 h-24 bg-primary-custom rounded-full flex items-center justify-center shadow-lg">
                <span className="text-white text-2xl">👋</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
