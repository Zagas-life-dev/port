"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { Plus, Edit, Trash2, Save, Calendar, Building, ArrowUp, ArrowDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { supabase, type Experience } from "@/lib/supabase"
import { useAuth } from "@/hooks/use-auth"

interface ExperienceFormData {
  role: string
  organization: string
  description: string
  start_date: string
  end_date: string
  current: boolean
}

export function ExperienceManager() {
  const { user } = useAuth()
  const [experience, setExperience] = useState<Experience[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [formData, setFormData] = useState<ExperienceFormData>({
    role: "",
    organization: "",
    description: "",
    start_date: "",
    end_date: "",
    current: false,
  })

  useEffect(() => {
    if (user) {
      fetchExperience()
    }
  }, [user])

  const fetchExperience = async () => {
    try {
      const { data, error } = await supabase
        .from("experience")
        .select("*")
        .eq("user_id", user?.id)
        .order("order_index", { ascending: true })

      if (error) {
        console.error("Error fetching experience:", error)
        return
      }

      setExperience(data || [])
    } catch (error) {
      console.error("Error fetching experience:", error)
    } finally {
      setLoading(false)
    }
  }

  const resetForm = () => {
    setFormData({
      role: "",
      organization: "",
      description: "",
      start_date: "",
      end_date: "",
      current: false,
    })
    setEditingId(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return

    setSaving(true)
    try {
      const experienceData = {
        user_id: user.id,
        role: formData.role,
        organization: formData.organization,
        description: formData.description || null,
        start_date: formData.start_date || null,
        end_date: formData.current ? null : formData.end_date || null,
        current: formData.current,
        order_index: editingId ? undefined : experience.length,
      }

      if (editingId) {
        const { error } = await supabase
          .from("experience")
          .update(experienceData)
          .eq("id", editingId)
          .eq("user_id", user.id)

        if (error) throw error
      } else {
        const { error } = await supabase.from("experience").insert([experienceData])

        if (error) throw error
      }

      await fetchExperience()
      resetForm()
      setIsDialogOpen(false)
    } catch (error) {
      console.error("Error saving experience:", error)
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = (exp: Experience) => {
    setFormData({
      role: exp.role,
      organization: exp.organization,
      description: exp.description || "",
      start_date: exp.start_date || "",
      end_date: exp.end_date || "",
      current: exp.current,
    })
    setEditingId(exp.id)
    setIsDialogOpen(true)
  }

  const handleDelete = async (id: string) => {
    if (!user || !confirm("Are you sure you want to delete this experience?")) return

    try {
      const { error } = await supabase.from("experience").delete().eq("id", id).eq("user_id", user.id)

      if (error) throw error

      await fetchExperience()
    } catch (error) {
      console.error("Error deleting experience:", error)
    }
  }

  const moveExperience = async (id: string, direction: "up" | "down") => {
    if (!user) return

    const currentIndex = experience.findIndex((exp) => exp.id === id)
    if (currentIndex === -1) return

    const newIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1
    if (newIndex < 0 || newIndex >= experience.length) return

    const updates = [
      {
        id: experience[currentIndex].id,
        order_index: experience[newIndex].order_index,
      },
      {
        id: experience[newIndex].id,
        order_index: experience[currentIndex].order_index,
      },
    ]

    try {
      for (const update of updates) {
        const { error } = await supabase
          .from("experience")
          .update({ order_index: update.order_index })
          .eq("id", update.id)
          .eq("user_id", user.id)

        if (error) throw error
      }

      await fetchExperience()
    } catch (error) {
      console.error("Error reordering experience:", error)
    }
  }

  const formatDate = (dateString: string) => {
    if (!dateString) return ""
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
    })
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-6xl mx-auto px-6 py-12">
          <div className="mb-12">
            <div className="h-8 bg-gray-300 rounded w-64 mb-3"></div>
            <div className="h-5 bg-gray-300 rounded w-96"></div>
          </div>
          <div className="space-y-8">
            {[...Array(3)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardHeader className="pb-6">
                  <div className="h-6 bg-gray-300 rounded w-3/4 mb-2"></div>
                  <div className="h-4 bg-gray-300 rounded w-1/2"></div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="h-3 bg-gray-300 rounded"></div>
                    <div className="h-3 bg-gray-300 rounded w-5/6"></div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-6 py-12">
        {/* Header Section */}
        <div className="mb-12">
          <div className="flex items-start justify-between">
            <div className="space-y-3">
              <h1 className="text-4xl font-bold text-gray-900">Work Experience</h1>
              <p className="text-lg text-gray-600 max-w-2xl">
                Manage your professional experience and career history. Add, edit, and organize your work experiences to
                showcase your professional journey.
              </p>
            </div>
            <Dialog
              open={isDialogOpen}
              onOpenChange={(open) => {
                setIsDialogOpen(open)
                if (!open) {
                  resetForm()
                }
              }}
            >
              <DialogTrigger asChild>
                <Button
                  size="lg"
                  onClick={() => {
                    resetForm()
                    setIsDialogOpen(true)
                  }}
                  className="px-6"
                >
                  <Plus className="h-5 w-5 mr-2" />
                  Add Experience
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                <DialogHeader className="pb-6">
                  <DialogTitle className="text-2xl">{editingId ? "Edit Experience" : "Add New Experience"}</DialogTitle>
                  <DialogDescription className="text-base">
                    {editingId ? "Update your work experience details." : "Add a new work experience to your profile."}
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-3">
                      <Label htmlFor="role" className="text-sm font-medium">
                        Job Title *
                      </Label>
                      <Input
                        id="role"
                        value={formData.role}
                        onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                        placeholder="e.g. Senior Software Engineer"
                        required
                        className="h-11"
                      />
                    </div>
                    <div className="space-y-3">
                      <Label htmlFor="organization" className="text-sm font-medium">
                        Company *
                      </Label>
                      <Input
                        id="organization"
                        value={formData.organization}
                        onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
                        placeholder="e.g. Tech Corp Inc."
                        required
                        className="h-11"
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <Label htmlFor="description" className="text-sm font-medium">
                      Description
                    </Label>
                    <Textarea
                      id="description"
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Describe your role, responsibilities, and achievements..."
                      rows={5}
                      className="resize-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-3">
                      <Label htmlFor="start_date" className="text-sm font-medium">
                        Start Date
                      </Label>
                      <Input
                        id="start_date"
                        type="date"
                        value={formData.start_date}
                        onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                        className="h-11"
                      />
                    </div>
                    <div className="space-y-3">
                      <Label htmlFor="end_date" className="text-sm font-medium">
                        End Date
                      </Label>
                      <Input
                        id="end_date"
                        type="date"
                        value={formData.end_date}
                        onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                        disabled={formData.current}
                        className="h-11"
                      />
                    </div>
                  </div>

                  <div className="flex items-center space-x-3 py-2">
                    <Switch
                      id="current"
                      checked={formData.current}
                      onCheckedChange={(checked) =>
                        setFormData({ ...formData, current: checked, end_date: checked ? "" : formData.end_date })
                      }
                    />
                    <Label htmlFor="current" className="text-sm font-medium">
                      I currently work here
                    </Label>
                  </div>

                  <div className="flex justify-end space-x-4 pt-6 border-t">
                    <Button
                      type="button"
                      variant="outline"
                      size="lg"
                      onClick={() => {
                        resetForm()
                        setIsDialogOpen(false)
                      }}
                      className="px-6"
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={saving} size="lg" className="px-6">
                      {saving ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="h-4 w-4 mr-2" />
                          {editingId ? "Update" : "Add"} Experience
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Content Section */}
        {experience.length === 0 ? (
          <Card className="border-2 border-dashed border-gray-300">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-6">
                <Building className="h-8 w-8 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3">No work experience added yet</h3>
              <p className="text-gray-600 text-center mb-8 max-w-md">
                Start building your professional profile by adding your work experience and career milestones.
              </p>
              <Button
                size="lg"
                onClick={() => {
                  resetForm()
                  setIsDialogOpen(true)
                }}
                className="px-6"
              >
                <Plus className="h-5 w-5 mr-2" />
                Add Your First Experience
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-8">
            {experience.map((exp, index) => (
              <Card key={exp.id} className="hover:shadow-lg transition-all duration-200 border-l-4 border-l-blue-500">
                <CardHeader className="pb-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 space-y-3">
                      <div className="flex items-center gap-3">
                        <CardTitle className="text-xl text-gray-900">{exp.role}</CardTitle>
                        {exp.current && (
                          <Badge className="bg-green-100 text-green-800 border-green-200 px-3 py-1">Current</Badge>
                        )}
                      </div>
                      <CardDescription className="text-lg font-medium text-blue-600">
                        {exp.organization}
                      </CardDescription>
                      <div className="flex items-center text-sm text-gray-500">
                        <Calendar className="h-4 w-4 mr-2" />
                        <span>
                          {exp.start_date && formatDate(exp.start_date)} -{" "}
                          {exp.current ? "Present" : exp.end_date ? formatDate(exp.end_date) : "Present"}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="flex flex-col space-y-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => moveExperience(exp.id, "up")}
                          disabled={index === 0}
                          className="h-9 w-9 p-0"
                        >
                          <ArrowUp className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => moveExperience(exp.id, "down")}
                          disabled={index === experience.length - 1}
                          className="h-9 w-9 p-0"
                        >
                          <ArrowDown className="h-4 w-4" />
                        </Button>
                      </div>
                      <Button variant="outline" size="sm" onClick={() => handleEdit(exp)} className="px-4">
                        <Edit className="h-4 w-4 mr-2" />
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDelete(exp.id)}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50 px-4"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                {exp.description && (
                  <CardContent className="pt-0">
                    <div className="bg-gray-50 rounded-lg p-6">
                      <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{exp.description}</p>
                    </div>
                  </CardContent>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
