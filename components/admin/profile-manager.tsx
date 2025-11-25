"use client"

import type React from "react"

import { useState, useEffect } from "react"
import Image from "next/image"
import {
  Camera,
  Save,
  Loader2,
  User,
  Mail,
  MapPin,
  Phone,
  Globe,
  Github,
  Linkedin,
  Twitter,
  Instagram,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import { supabase, type Profile } from "@/lib/supabase"
import { useAuth } from "@/hooks/use-auth"

export function ProfileManager() {
  const { user } = useAuth()
  const [profile, setProfile] = useState<Partial<Profile>>({
    name: "",
    title: "",
    bio: "",
    email: "",
    phone: "",
    location: "",
    profile_photo: "",
    social_links: {},
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState("")
  const [imageUploading, setImageUploading] = useState(false)

  useEffect(() => {
    if (user) {
      fetchProfile()
    }
  }, [user])

  const fetchProfile = async () => {
    try {
      const { data, error } = await supabase.from("profiles").select("*").eq("id", user?.id).single()

      if (error && error.code !== "PGRST116") {
        console.error("Error fetching profile:", error)
        return
      }

      if (data) {
        setProfile(data)
      }
    } catch (error) {
      console.error("Error fetching profile:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (field: keyof Profile, value: string) => {
    setProfile((prev) => ({
      ...prev,
      [field]: value,
    }))
  }

  const handleSocialLinkChange = (platform: string, value: string) => {
    setProfile((prev) => ({
      ...prev,
      social_links: {
        ...prev.social_links,
        [platform]: value,
      },
    }))
  }

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file || !user) return

    setImageUploading(true)
    setError("")

    try {
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        throw new Error("File size must be less than 5MB")
      }

      // Validate file type
      if (!file.type.startsWith("image/")) {
        throw new Error("Please select a valid image file")
      }

      // Create a unique filename with timestamp
      const fileExt = file.name.split(".").pop()?.toLowerCase()
      const fileName = `${user.id}-${Date.now()}.${fileExt}`
      const filePath = `${fileName}`

      console.log("Uploading file:", filePath)

      // Delete any existing profile images for this user
      try {
        const { data: existingFiles } = await supabase.storage.from("profile-images").list("", { search: user.id })

        if (existingFiles && existingFiles.length > 0) {
          const filesToDelete = existingFiles.map((file) => file.name)
          await supabase.storage.from("profile-images").remove(filesToDelete)
        }
      } catch (deleteError) {
        console.log("No existing files to delete or error deleting:", deleteError)
      }

      // Upload the new file
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("profile-images")
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: true,
        })

      if (uploadError) {
        console.error("Upload error:", uploadError)
        throw new Error(`Upload failed: ${uploadError.message}`)
      }

      console.log("Upload successful:", uploadData)

      // Get the public URL
      const {
        data: { publicUrl },
      } = supabase.storage.from("profile-images").getPublicUrl(filePath)

      console.log("Public URL:", publicUrl)

      // Update profile with new image URL
      setProfile((prev) => ({
        ...prev,
        profile_photo: publicUrl,
      }))

      // Clear the file input
      event.target.value = ""
    } catch (error: any) {
      console.error("Error uploading image:", error)
      setError(error.message || "Failed to upload image. Please try again.")
    } finally {
      setImageUploading(false)
    }
  }

  const handleSave = async () => {
    if (!user) return

    setSaving(true)
    setError("")
    setSuccess(false)

    try {
      // Validate required fields
      if (!profile.name?.trim()) {
        throw new Error("Name is required")
      }

      // Prepare the data for upsert
      const profileData = {
        id: user.id,
        name: profile.name.trim(),
        title: profile.title?.trim() || "",
        bio: profile.bio?.trim() || "",
        email: profile.email?.trim() || "",
        phone: profile.phone?.trim() || "",
        location: profile.location?.trim() || "",
        profile_photo: profile.profile_photo || "",
        social_links: profile.social_links || {},
        updated_at: new Date().toISOString(),
      }

      const { error } = await supabase.from("profiles").upsert(profileData, { onConflict: "id" })

      if (error) throw error

      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)

      // Refresh the profile data
      await fetchProfile()
    } catch (error: any) {
      console.error("Error saving profile:", error)
      setError(error.message || "Failed to save profile. Please try again.")
    } finally {
      setSaving(false)
    }
  }

  const socialPlatforms = [
    { key: "github", label: "GitHub", icon: Github, placeholder: "https://github.com/username" },
    { key: "linkedin", label: "LinkedIn", icon: Linkedin, placeholder: "https://linkedin.com/in/username" },
    { key: "twitter", label: "Twitter", icon: Twitter, placeholder: "https://twitter.com/username" },
    { key: "instagram", label: "Instagram", icon: Instagram, placeholder: "https://instagram.com/username" },
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex items-center gap-2">
          <Loader2 className="h-6 w-6 animate-spin" />
          <span>Loading profile...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Profile Management</h1>
          <p className="text-gray-600 mt-2">Update your personal information and social links</p>
        </div>
        <Button
          onClick={handleSave}
          disabled={saving}
          size="lg"
          className="bg-primary-custom hover:bg-primary-custom/90"
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="h-4 w-4 mr-2" />
              Save Changes
            </>
          )}
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert className="border-green-200 bg-green-50">
          <AlertDescription className="text-green-800">
            ✅ Profile updated successfully! Changes are now live on your website.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Profile Photo Section */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Camera className="h-5 w-5" />
              Profile Photo
            </CardTitle>
            <CardDescription>Upload a professional photo that represents you</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col items-center space-y-4">
              <div className="relative w-40 h-40 rounded-full overflow-hidden border-4 border-gray-200">
                {profile.profile_photo ? (
                  <Image
                    src={profile.profile_photo || "/placeholder.svg"}
                    alt="Profile"
                    width={160}
                    height={160}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-primary-custom to-accent-custom flex items-center justify-center">
                    <User className="h-16 w-16 text-white" />
                  </div>
                )}
                {imageUploading && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                    <Loader2 className="h-8 w-8 text-white animate-spin" />
                  </div>
                )}
              </div>

              <div className="w-full">
                <Label htmlFor="photo-upload" className="cursor-pointer">
                  <div className="flex items-center justify-center w-full px-4 py-2 border-2 border-dashed border-gray-300 rounded-lg hover:border-primary-custom transition-colors">
                    <Camera className="h-4 w-4 mr-2" />
                    {imageUploading ? "Uploading..." : "Change Photo"}
                  </div>
                </Label>
                <Input
                  id="photo-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                  disabled={imageUploading}
                />
                <p className="text-xs text-gray-500 mt-2 text-center">
                  Recommended: Square image, at least 400x400px, max 5MB
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Basic Information */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Basic Information
            </CardTitle>
            <CardDescription>Your core profile information</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name *</Label>
                <Input
                  id="name"
                  value={profile.name || ""}
                  onChange={(e) => handleInputChange("name", e.target.value)}
                  placeholder="John Doe"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="title">Professional Title</Label>
                <Input
                  id="title"
                  value={profile.title || ""}
                  onChange={(e) => handleInputChange("title", e.target.value)}
                  placeholder="Full Stack Developer"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="bio">Bio</Label>
              <Textarea
                id="bio"
                value={profile.bio || ""}
                onChange={(e) => handleInputChange("bio", e.target.value)}
                placeholder="Tell visitors about yourself, your experience, and what you're passionate about..."
                rows={4}
                className="resize-none"
                maxLength={500}
              />
              <p className="text-xs text-gray-500">{profile.bio?.length || 0}/500 characters</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Contact Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Contact Information
          </CardTitle>
          <CardDescription>How people can reach you</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="email" className="flex items-center gap-2">
                <Mail className="h-4 w-4" />
                Email
              </Label>
              <Input
                id="email"
                type="email"
                value={profile.email || ""}
                onChange={(e) => handleInputChange("email", e.target.value)}
                placeholder="john@example.com"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone" className="flex items-center gap-2">
                <Phone className="h-4 w-4" />
                Phone
              </Label>
              <Input
                id="phone"
                type="tel"
                value={profile.phone || ""}
                onChange={(e) => handleInputChange("phone", e.target.value)}
                placeholder="+1 (555) 123-4567"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="location" className="flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                Location
              </Label>
              <Input
                id="location"
                value={profile.location || ""}
                onChange={(e) => handleInputChange("location", e.target.value)}
                placeholder="San Francisco, CA"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Social Links */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Globe className="h-5 w-5" />
            Social Links
          </CardTitle>
          <CardDescription>Connect your social media profiles</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {socialPlatforms.map(({ key, label, icon: Icon, placeholder }) => (
              <div key={key} className="space-y-2">
                <Label htmlFor={key} className="flex items-center gap-2">
                  <Icon className="h-4 w-4" />
                  {label}
                </Label>
                <Input
                  id={key}
                  type="url"
                  value={profile.social_links?.[key] || ""}
                  onChange={(e) => handleSocialLinkChange(key, e.target.value)}
                  placeholder={placeholder}
                />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Preview Section */}
      <Card>
        <CardHeader>
          <CardTitle>Preview</CardTitle>
          <CardDescription>How your profile will appear on your website</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="bg-gradient-to-br from-blue-50 to-indigo-100 p-8 rounded-lg">
            <div className="flex flex-col md:flex-row items-center gap-6">
              <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-white shadow-lg flex-shrink-0">
                {profile.profile_photo ? (
                  <Image
                    src={profile.profile_photo || "/placeholder.svg"}
                    alt="Profile preview"
                    width={96}
                    height={96}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-primary-custom to-accent-custom flex items-center justify-center">
                    <span className="text-white text-2xl font-bold">{profile.name?.charAt(0) || "?"}</span>
                  </div>
                )}
              </div>

              <div className="text-center md:text-left">
                <h3 className="text-2xl font-bold text-gray-900 mb-2">{profile.name || "Your Name"}</h3>
                {profile.title && <p className="text-lg text-primary-custom font-medium mb-2">{profile.title}</p>}
                {profile.bio && <p className="text-gray-700 mb-3 max-w-2xl">{profile.bio}</p>}
                <div className="flex flex-wrap gap-2 justify-center md:justify-start">
                  {profile.location && (
                    <span className="inline-flex items-center gap-1 text-sm text-gray-600">
                      <MapPin className="h-3 w-3" />
                      {profile.location}
                    </span>
                  )}
                  {profile.email && (
                    <span className="inline-flex items-center gap-1 text-sm text-gray-600">
                      <Mail className="h-3 w-3" />
                      {profile.email}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Separator />

      <div className="flex justify-end">
        <Button
          onClick={handleSave}
          disabled={saving}
          size="lg"
          className="bg-primary-custom hover:bg-primary-custom/90"
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Saving Changes...
            </>
          ) : (
            <>
              <Save className="h-4 w-4 mr-2" />
              Save  Changes
            </>
          )}
        </Button>
      </div>
    </div>
  )
}
