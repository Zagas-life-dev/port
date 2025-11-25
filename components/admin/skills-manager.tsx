"use client"

import { useState, useEffect } from "react"
import {
  Plus,
  Edit,
  Trash2,
  Save,
  Loader2,
  BarChart3,
  Code,
  Palette,
  Database,
  Globe,
  Wrench,
  Star,
  GripVertical,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Progress } from "@/components/ui/progress"
import { supabase, type Skill } from "@/lib/supabase"
import { useAuth } from "@/hooks/use-auth"

interface SkillFormData {
  name: string
  category: string
  proficiency: number
  order_index: number
}

const defaultFormData: SkillFormData = {
  name: "",
  category: "",
  proficiency: 3,
  order_index: 0,
}

const skillCategories = [
  { value: "Programming", label: "Programming Languages", icon: Code, color: "bg-blue-500" },
  { value: "Frontend", label: "Frontend Development", icon: Globe, color: "bg-green-500" },
  { value: "Backend", label: "Backend Development", icon: Database, color: "bg-purple-500" },
  { value: "Database", label: "Databases", icon: Database, color: "bg-orange-500" },
  { value: "Design", label: "Design & UI/UX", icon: Palette, color: "bg-pink-500" },
  { value: "Tools", label: "Tools & DevOps", icon: Wrench, color: "bg-gray-500" },
  { value: "Other", label: "Other Skills", icon: Star, color: "bg-indigo-500" },
] as const

const proficiencyLevels = [
  { value: 1, label: "Beginner", description: "Basic understanding", color: "bg-red-500" },
  { value: 2, label: "Novice", description: "Limited experience", color: "bg-orange-500" },
  { value: 3, label: "Intermediate", description: "Practical application", color: "bg-yellow-500" },
  { value: 4, label: "Advanced", description: "Applied theory", color: "bg-blue-500" },
  { value: 5, label: "Expert", description: "Recognized authority", color: "bg-green-500" },
] as const

export function SkillsManager() {
  const { user } = useAuth()
  const [skills, setSkills] = useState<Skill[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [success, setSuccess] = useState("")
  const [error, setError] = useState("")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingSkill, setEditingSkill] = useState<Skill | null>(null)
  const [formData, setFormData] = useState<SkillFormData>(defaultFormData)
  const [selectedCategory, setSelectedCategory] = useState<string>("all")

  useEffect(() => {
    if (user) {
      fetchSkills()
    }
  }, [user])

  const fetchSkills = async () => {
    try {
      const { data, error } = await supabase
        .from("skills")
        .select("*")
        .eq("user_id", user?.id)
        .order("order_index", { ascending: true })

      if (error) throw error

      setSkills(data || [])
    } catch (error) {
      console.error("Error fetching skills:", error)
      setError("Failed to load skills")
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (field: keyof SkillFormData, value: string | number) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }))
  }

  const handleSave = async () => {
    if (!user) return

    setSaving(true)
    setError("")
    setSuccess("")

    try {
      // Validate required fields
      if (!formData.name.trim()) {
        throw new Error("Skill name is required")
      }

      if (!formData.category.trim()) {
        throw new Error("Category is required")
      }

      if (formData.proficiency < 1 || formData.proficiency > 5) {
        throw new Error("Proficiency must be between 1 and 5")
      }

      const skillData = {
        user_id: user.id,
        name: formData.name.trim(),
        category: formData.category.trim(),
        proficiency: formData.proficiency,
        order_index: formData.order_index,
      }

      if (editingSkill) {
        // Update existing skill
        const { error } = await supabase.from("skills").update(skillData).eq("id", editingSkill.id)

        if (error) throw error
        setSuccess("Skill updated successfully!")
      } else {
        // Create new skill
        const { error } = await supabase.from("skills").insert([skillData])

        if (error) throw error
        setSuccess("Skill created successfully!")
      }

      // Reset form and close dialog
      setFormData(defaultFormData)
      setEditingSkill(null)
      setIsDialogOpen(false)

      // Refresh skills
      await fetchSkills()

      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(""), 3000)
    } catch (error: any) {
      console.error("Error saving skill:", error)
      setError(error.message || "Failed to save skill")
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = (skill: Skill) => {
    setEditingSkill(skill)
    setFormData({
      name: skill.name,
      category: skill.category || "",
      proficiency: skill.proficiency,
      order_index: skill.order_index,
    })
    setIsDialogOpen(true)
  }

  const handleDelete = async (skill: Skill) => {
    if (!confirm(`Are you sure you want to delete "${skill.name}"?`)) return

    try {
      const { error } = await supabase.from("skills").delete().eq("id", skill.id)

      if (error) throw error

      setSuccess("Skill deleted successfully!")
      await fetchSkills()
      setTimeout(() => setSuccess(""), 3000)
    } catch (error: any) {
      console.error("Error deleting skill:", error)
      setError(error.message || "Failed to delete skill")
    }
  }

  const handleNewSkill = () => {
    setEditingSkill(null)
    setFormData({ ...defaultFormData, order_index: skills.length })
    setIsDialogOpen(true)
  }

  const handleCloseDialog = () => {
    setIsDialogOpen(false)
    setEditingSkill(null)
    setFormData(defaultFormData)
    setError("")
  }

  const updateSkillOrder = async (skillId: string, newOrderIndex: number) => {
    try {
      const { error } = await supabase.from("skills").update({ order_index: newOrderIndex }).eq("id", skillId)

      if (error) throw error

      await fetchSkills()
    } catch (error) {
      console.error("Error updating skill order:", error)
    }
  }

  const getCategoryConfig = (category: string) => {
    return skillCategories.find((c) => c.value === category) || skillCategories[skillCategories.length - 1]
  }

  const getProficiencyConfig = (proficiency: number) => {
    return proficiencyLevels.find((p) => p.value === proficiency) || proficiencyLevels[2]
  }

  const getFilteredSkills = () => {
    if (selectedCategory === "all") return skills
    return skills.filter((skill) => skill.category === selectedCategory)
  }

  const getSkillsByCategory = () => {
    const grouped = skills.reduce(
      (acc, skill) => {
        const category = skill.category || "Other"
        if (!acc[category]) {
          acc[category] = []
        }
        acc[category].push(skill)
        return acc
      },
      {} as Record<string, Skill[]>,
    )

    // Sort each category by order_index
    Object.keys(grouped).forEach((category) => {
      grouped[category].sort((a, b) => a.order_index - b.order_index)
    })

    return grouped
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex items-center gap-2">
          <Loader2 className="h-6 w-6 animate-spin" />
          <span>Loading skills...</span>
        </div>
      </div>
    )
  }

  const skillsByCategory = getSkillsByCategory()
  const categories = Object.keys(skillsByCategory)

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Skills Management</h1>
          <p className="text-gray-600 mt-2">Manage your technical skills and proficiency levels</p>
        </div>
        <Button onClick={handleNewSkill} size="lg" className="bg-primary-custom hover:bg-primary-custom/90">
          <Plus className="h-4 w-4 mr-2" />
          Add Skill
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert className="border-green-200 bg-green-50">
          <AlertDescription className="text-green-800">✅ {success}</AlertDescription>
        </Alert>
      )}

      {/* Category Filter */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Filter by Category
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            <Button
              variant={selectedCategory === "all" ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory("all")}
              className={selectedCategory === "all" ? "bg-primary-custom hover:bg-primary-custom/90" : ""}
            >
               Skills ({skills.length})
            </Button>
            {skillCategories.map((category) => {
              const count = skills.filter((skill) => skill.category === category.value).length
              if (count === 0) return null

              return (
                <Button
                  key={category.value}
                  variant={selectedCategory === category.value ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedCategory(category.value)}
                  className={selectedCategory === category.value ? "bg-primary-custom hover:bg-primary-custom/90" : ""}
                >
                  <category.icon className="h-3 w-3 mr-1" />
                  {category.label} ({count})
                </Button>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Skills Display */}
      {skills.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <BarChart3 className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No skills yet</h3>
            <p className="text-gray-600 mb-4">Start building your skills portfolio by adding your first skill.</p>
            <Button onClick={handleNewSkill} className="bg-primary-custom hover:bg-primary-custom/90">
              <Plus className="h-4 w-4 mr-2" />
              Add Your First Skill
            </Button>
          </CardContent>
        </Card>
      ) : selectedCategory === "all" ? (
        // Show skills grouped by category
        <div className="space-y-8">
          {categories.map((categoryName) => {
            const categoryConfig = getCategoryConfig(categoryName)
            const categorySkills = skillsByCategory[categoryName]

            return (
              <Card key={categoryName}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <categoryConfig.icon className="h-5 w-5" />
                    {categoryConfig.label}
                    <Badge variant="secondary">{categorySkills.length}</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {categorySkills.map((skill) => (
                      <SkillCard
                        key={skill.id}
                        skill={skill}
                        onEdit={handleEdit}
                        onDelete={handleDelete}
                        onUpdateOrder={updateSkillOrder}
                      />
                    ))}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      ) : (
        // Show filtered skills
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {(() => {
                const CategoryIcon = getCategoryConfig(selectedCategory).icon
                return <CategoryIcon className="h-5 w-5" />
              })()}
              {getCategoryConfig(selectedCategory).label}
              <Badge variant="secondary">{getFilteredSkills().length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {getFilteredSkills().map((skill) => (
                <SkillCard
                  key={skill.id}
                  skill={skill}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                  onUpdateOrder={updateSkillOrder}
                />
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Skill Form Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingSkill ? "Edit Skill" : "Add New Skill"}</DialogTitle>
            <DialogDescription>
              {editingSkill ? "Update your skill information" : "Add a new skill to your portfolio"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            {/* Basic Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Skill Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => handleInputChange("name", e.target.value)}
                  placeholder="JavaScript, React, Python..."
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="category">Category *</Label>
                <Select value={formData.category} onValueChange={(value) => handleInputChange("category", value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {skillCategories.map((category) => (
                      <SelectItem key={category.value} value={category.value}>
                        <div className="flex items-center gap-2">
                          <category.icon className="h-4 w-4" />
                          {category.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Proficiency Level */}
            <div className="space-y-4">
              <Label>Proficiency Level *</Label>
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <span className="text-sm font-medium w-20">Level {formData.proficiency}</span>
                  <Progress value={(formData.proficiency / 5) * 100} className="flex-1" />
                  <Badge className={`${getProficiencyConfig(formData.proficiency).color} text-white`}>
                    {getProficiencyConfig(formData.proficiency).label}
                  </Badge>
                </div>

                <div className="grid grid-cols-5 gap-2">
                  {proficiencyLevels.map((level) => (
                    <Button
                      key={level.value}
                      type="button"
                      variant={formData.proficiency === level.value ? "default" : "outline"}
                      size="sm"
                      onClick={() => handleInputChange("proficiency", level.value)}
                      className={
                        formData.proficiency === level.value ? `${level.color} text-white hover:${level.color}/90` : ""
                      }
                    >
                      {level.value}
                    </Button>
                  ))}
                </div>

                <div className="text-sm text-gray-600">
                  <strong>{getProficiencyConfig(formData.proficiency).label}:</strong>{" "}
                  {getProficiencyConfig(formData.proficiency).description}
                </div>
              </div>
            </div>

            {/* Display Order */}
            <div className="space-y-2">
              <Label htmlFor="order_index">Display Order</Label>
              <Input
                id="order_index"
                type="number"
                min="0"
                value={formData.order_index}
                onChange={(e) => handleInputChange("order_index", Number.parseInt(e.target.value) || 0)}
                placeholder="0"
              />
              <p className="text-xs text-gray-500">Lower numbers appear first within the category</p>
            </div>

            {/* Preview */}
            <div className="space-y-2">
              <Label>Preview</Label>
              <Card className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium">{formData.name || "Skill Name"}</span>
                  <Badge className={`${getProficiencyConfig(formData.proficiency).color} text-white text-xs`}>
                    {formData.proficiency}/5
                  </Badge>
                </div>
                <Progress value={(formData.proficiency / 5) * 100} className="h-2" />
              </Card>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button variant="outline" onClick={handleCloseDialog}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving} className="bg-primary-custom hover:bg-primary-custom/90">
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  {editingSkill ? "Update Skill" : "Create Skill"}
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// Skill Card Component
function SkillCard({
  skill,
  onEdit,
  onDelete,
  onUpdateOrder,
}: {
  skill: Skill
  onEdit: (skill: Skill) => void
  onDelete: (skill: Skill) => void
  onUpdateOrder: (skillId: string, newOrder: number) => void
}) {
  const proficiencyConfig = proficiencyLevels.find((p) => p.value === skill.proficiency) || proficiencyLevels[2]

  return (
    <Card className="group hover:shadow-lg transition-shadow duration-300">
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1">
            <h3 className="font-medium text-gray-900 mb-1">{skill.name}</h3>
            <Badge variant="secondary" className="text-xs">
              {skill.category}
            </Badge>
          </div>
          <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
            <Button size="sm" variant="ghost" className="h-6 w-6 p-0">
              <GripVertical className="h-3 w-3 text-gray-400" />
            </Button>
            <Button size="sm" variant="secondary" onClick={() => onEdit(skill)} className="h-6 w-6 p-0">
              <Edit className="h-3 w-3" />
            </Button>
            <Button size="sm" variant="destructive" onClick={() => onDelete(skill)} className="h-6 w-6 p-0">
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">Proficiency</span>
            <Badge className={`${proficiencyConfig.color} text-white text-xs`}>
              {skill.proficiency}/5 - {proficiencyConfig.label}
            </Badge>
          </div>
          <Progress value={(skill.proficiency / 5) * 100} className="h-2" />
        </div>
      </CardContent>
    </Card>
  )
}
