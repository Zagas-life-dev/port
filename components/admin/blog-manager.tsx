"use client"

import type React from "react"

import { useState, useEffect } from "react"
import {
  Plus,
  Edit,
  Trash2,
  Save,
  Loader2,
  FileText,
  Star,
  Calendar,
  Tag,
  ImageIcon,
  ExternalLink,
  Search,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { supabase, type BlogPost } from "@/lib/supabase"
import { useAuth } from "@/hooks/use-auth"

interface BlogFormData {
  title: string
  slug: string
  content: string
  excerpt: string
  featured_image: string
  tags: string[]
  published: boolean
  featured: boolean
}

const defaultFormData: BlogFormData = {
  title: "",
  slug: "",
  content: "",
  excerpt: "",
  featured_image: "",
  tags: [],
  published: false,
  featured: false,
}

const blogCategories = [
  "Technology",
  "Programming",
  "Web Development",
  "Mobile Development",
  "Design",
  "Career",
  "Tutorial",
  "Opinion",
  "News",
  "Personal",
]

export default function BlogManager() {
  const { user } = useAuth()
  const [posts, setPosts] = useState<BlogPost[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [success, setSuccess] = useState("")
  const [error, setError] = useState("")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingPost, setEditingPost] = useState<BlogPost | null>(null)
  const [formData, setFormData] = useState<BlogFormData>(defaultFormData)
  const [tagInput, setTagInput] = useState("")
  const [imageUploading, setImageUploading] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [filterStatus, setFilterStatus] = useState<"all" | "published" | "draft">("all")
  const [previewMode, setPreviewMode] = useState(false)

  useEffect(() => {
    if (user) {
      fetchPosts()
    }
  }, [user])

  const fetchPosts = async () => {
    try {
      const { data, error } = await supabase
        .from("blog_posts")
        .select("*")
        .eq("user_id", user?.id)
        .order("created_at", { ascending: false })

      if (error) throw error

      setPosts(data || [])
    } catch (error) {
      console.error("Error fetching blog posts:", error)
      setError("Failed to load blog posts")
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (field: keyof BlogFormData, value: string | boolean | string[]) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }))

    // Auto-generate slug from title
    if (field === "title" && typeof value === "string") {
      const slug = value
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .trim()
      setFormData((prev) => ({
        ...prev,
        slug: slug,
      }))
    }
  }

  const handleAddTag = () => {
    if (tagInput.trim() && !formData.tags.includes(tagInput.trim())) {
      setFormData((prev) => ({
        ...prev,
        tags: [...prev.tags, tagInput.trim()],
      }))
      setTagInput("")
    }
  }

  const handleRemoveTag = (tag: string) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.filter((t) => t !== tag),
    }))
  }

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file || !user) return

    setImageUploading(true)
    setError("")

    try {
      // Validate file
      if (file.size > 5 * 1024 * 1024) {
        throw new Error("File size must be less than 5MB")
      }

      if (!file.type.startsWith("image/")) {
        throw new Error("Please select a valid image file")
      }

      // Create filename
      const fileExt = file.name.split(".").pop()?.toLowerCase()
      const fileName = `blog-${Date.now()}.${fileExt}`

      // Upload to Supabase Storage
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("profile-images")
        .upload(`blog/${fileName}`, file, {
          cacheControl: "3600",
          upsert: true,
        })

      if (uploadError) throw uploadError

      // Get public URL
      const {
        data: { publicUrl },
      } = supabase.storage.from("profile-images").getPublicUrl(`blog/${fileName}`)

      setFormData((prev) => ({
        ...prev,
        featured_image: publicUrl,
      }))

      event.target.value = ""
    } catch (error: any) {
      console.error("Error uploading image:", error)
      setError(error.message || "Failed to upload image")
    } finally {
      setImageUploading(false)
    }
  }

  const handleSave = async () => {
    if (!user) return

    setSaving(true)
    setError("")
    setSuccess("")

    try {
      // Validate required fields
      if (!formData.title.trim()) {
        throw new Error("Blog post title is required")
      }

      if (!formData.slug.trim()) {
        throw new Error("Blog post slug is required")
      }

      if (!formData.content.trim()) {
        throw new Error("Blog post content is required")
      }

      // Check for duplicate slug
      const { data: existingPost } = await supabase
        .from("blog_posts")
        .select("id")
        .eq("slug", formData.slug.trim())
        .eq("user_id", user.id)
        .neq("id", editingPost?.id || "")
        .single()

      if (existingPost) {
        throw new Error("A blog post with this slug already exists")
      }

      const postData = {
        user_id: user.id,
        title: formData.title.trim(),
        slug: formData.slug.trim(),
        content: formData.content.trim(),
        excerpt: formData.excerpt.trim(),
        featured_image: formData.featured_image.trim(),
        tags: formData.tags,
        published: formData.published,
        featured: formData.featured,
        updated_at: new Date().toISOString(),
      }

      if (editingPost) {
        // Update existing post
        const { error } = await supabase.from("blog_posts").update(postData).eq("id", editingPost.id)

        if (error) throw error
        setSuccess("Blog post updated successfully!")
      } else {
        // Create new post
        const { error } = await supabase.from("blog_posts").insert([postData])

        if (error) throw error
        setSuccess("Blog post created successfully!")
      }

      // Reset form and close dialog
      setFormData(defaultFormData)
      setEditingPost(null)
      setIsDialogOpen(false)
      setTagInput("")
      setPreviewMode(false)

      // Refresh posts
      await fetchPosts()

      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(""), 3000)
    } catch (error: any) {
      console.error("Error saving blog post:", error)
      setError(error.message || "Failed to save blog post")
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = (post: BlogPost) => {
    setEditingPost(post)
    setFormData({
      title: post.title,
      slug: post.slug,
      content: post.content || "",
      excerpt: post.excerpt || "",
      featured_image: post.featured_image || "",
      tags: post.tags || [],
      published: post.published,
      featured: post.featured,
    })
    setIsDialogOpen(true)
  }

  const handleDelete = async (post: BlogPost) => {
    if (!confirm(`Are you sure you want to delete "${post.title}"?`)) return

    try {
      const { error } = await supabase.from("blog_posts").delete().eq("id", post.id)

      if (error) throw error

      setSuccess("Blog post deleted successfully!")
      await fetchPosts()
      setTimeout(() => setSuccess(""), 3000)
    } catch (error: any) {
      console.error("Error deleting blog post:", error)
      setError(error.message || "Failed to delete blog post")
    }
  }

  const handleTogglePublished = async (post: BlogPost) => {
    try {
      const { error } = await supabase.from("blog_posts").update({ published: !post.published }).eq("id", post.id)

      if (error) throw error

      setSuccess(`Blog post ${!post.published ? "published" : "unpublished"} successfully!`)
      await fetchPosts()
      setTimeout(() => setSuccess(""), 3000)
    } catch (error: any) {
      console.error("Error updating blog post:", error)
      setError(error.message || "Failed to update blog post")
    }
  }

  const handleNewPost = () => {
    setEditingPost(null)
    setFormData(defaultFormData)
    setTagInput("")
    setPreviewMode(false)
    setIsDialogOpen(true)
  }

  const handleCloseDialog = () => {
    setIsDialogOpen(false)
    setEditingPost(null)
    setFormData(defaultFormData)
    setTagInput("")
    setPreviewMode(false)
    setError("")
  }

  const getFilteredPosts = () => {
    let filtered = posts

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(
        (post) =>
          post.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          post.content?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          post.tags?.some((tag) => tag.toLowerCase().includes(searchTerm.toLowerCase())),
      )
    }

    // Filter by status
    if (filterStatus === "published") {
      filtered = filtered.filter((post) => post.published)
    } else if (filterStatus === "draft") {
      filtered = filtered.filter((post) => !post.published)
    }

    return filtered
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  }

  const renderMarkdown = (content: string) => {
    // Simple markdown rendering for preview
    return content
      .replace(/^# (.*$)/gim, "<h1>$1</h1>")
      .replace(/^## (.*$)/gim, "<h2>$1</h2>")
      .replace(/^### (.*$)/gim, "<h3>$1</h3>")
      .replace(/\*\*(.*)\*\*/gim, "<strong>$1</strong>")
      .replace(/\*(.*)\*/gim, "<em>$1</em>")
      .replace(/\n/gim, "<br>")
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex items-center gap-2">
          <Loader2 className="h-6 w-6 animate-spin" />
          <span>Loading blog posts...</span>
        </div>
      </div>
    )
  }

  const filteredPosts = getFilteredPosts()

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Blog Management</h1>
          <p className="text-gray-600 mt-2">Create and manage your blog posts and articles</p>
        </div>
        <Button onClick={handleNewPost} size="lg" className="bg-primary-custom hover:bg-primary-custom/90">
          <Plus className="h-4 w-4 mr-2" />
          New Post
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

      {/* Search and Filter */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="h-5 w-5" />
            Search & Filter
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <Input
                placeholder="Search posts by title, content, or tags..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full"
              />
            </div>
            <Select value={filterStatus} onValueChange={(value: any) => setFilterStatus(value)}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all"> Posts ({posts.length})</SelectItem>
                <SelectItem value="published">Published ({posts.filter((p) => p.published).length})</SelectItem>
                <SelectItem value="draft">Drafts ({posts.filter((p) => !p.published).length})</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Blog Posts List */}
      {posts.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <FileText className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No blog posts yet</h3>
            <p className="text-gray-600 mb-4">
              Start sharing your thoughts and expertise by creating your first blog post.
            </p>
            <Button onClick={handleNewPost} className="bg-primary-custom hover:bg-primary-custom/90">
              <Plus className="h-4 w-4 mr-2" />
              Write Your First Post
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPosts.map((post) => (
            <BlogPostCard
              key={post.id}
              post={post}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onTogglePublished={handleTogglePublished}
            />
          ))}
        </div>
      )}

      {filteredPosts.length === 0 && posts.length > 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <Search className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No posts found</h3>
            <p className="text-gray-600">Try adjusting your search terms or filters.</p>
          </CardContent>
        </Card>
      )}

      {/* Blog Post Form Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingPost ? "Edit Blog Post" : "Create New Blog Post"}</DialogTitle>
            <DialogDescription>
              {editingPost ? "Update your blog post" : "Write and publish a new blog post"}
            </DialogDescription>
          </DialogHeader>

          <Tabs value={previewMode ? "preview" : "edit"} onValueChange={(value) => setPreviewMode(value === "preview")}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="edit">Edit</TabsTrigger>
              <TabsTrigger value="preview">Preview</TabsTrigger>
            </TabsList>

            <TabsContent value="edit" className="space-y-6">
              {/* Basic Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Post Title *</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => handleInputChange("title", e.target.value)}
                    placeholder="Enter your blog post title"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="slug">URL Slug *</Label>
                  <Input
                    id="slug"
                    value={formData.slug}
                    onChange={(e) => handleInputChange("slug", e.target.value)}
                    placeholder="url-friendly-slug"
                    required
                  />
                  <p className="text-xs text-gray-500">Auto-generated from title, but you can customize it</p>
                </div>
              </div>

              {/* Content */}
              <div className="space-y-2">
                <Label htmlFor="content">Content *</Label>
                <Textarea
                  id="content"
                  value={formData.content}
                  onChange={(e) => handleInputChange("content", e.target.value)}
                  placeholder="Write your blog post content here... You can use Markdown formatting."
                  rows={12}
                  className="resize-none font-mono"
                  required
                />
                <p className="text-xs text-gray-500">
                  Supports Markdown: **bold**, *italic*, # Heading, ## Subheading, etc.
                </p>
              </div>

              {/* Excerpt */}
              <div className="space-y-2">
                <Label htmlFor="excerpt">Excerpt</Label>
                <Textarea
                  id="excerpt"
                  value={formData.excerpt}
                  onChange={(e) => handleInputChange("excerpt", e.target.value)}
                  placeholder="Brief summary of your post (optional)"
                  rows={3}
                  className="resize-none"
                  maxLength={300}
                />
                <p className="text-xs text-gray-500">{formData.excerpt.length}/300 characters</p>
              </div>

              {/* Featured Image */}
              <div className="space-y-4">
                <Label className="flex items-center gap-2">
                  <ImageIcon className="h-4 w-4" />
                  Featured Image
                </Label>

                {formData.featured_image && (
                  <div className="relative w-full h-48 rounded-lg overflow-hidden border">
                    <img
                      src={formData.featured_image || "/placeholder.svg"}
                      alt="Featured image preview"
                      className="w-full h-full object-cover"
                    />
                    <Button
                      size="sm"
                      variant="destructive"
                      className="absolute top-2 right-2"
                      onClick={() => handleInputChange("featured_image", "")}
                    >
                      Remove
                    </Button>
                  </div>
                )}

                <div className="flex gap-4">
                  <div className="flex-1">
                    <Input
                      value={formData.featured_image}
                      onChange={(e) => handleInputChange("featured_image", e.target.value)}
                      placeholder="https://example.com/image.jpg or upload below"
                    />
                  </div>
                  <div>
                    <Label htmlFor="image-upload" className="cursor-pointer">
                      <Button type="button" variant="outline" disabled={imageUploading} asChild>
                        <span>
                          {imageUploading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <ImageIcon className="h-4 w-4" />
                          )}
                          {imageUploading ? "Uploading..." : "Upload"}
                        </span>
                      </Button>
                    </Label>
                    <Input
                      id="image-upload"
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                      disabled={imageUploading}
                    />
                  </div>
                </div>
              </div>

              {/* Tags */}
              <div className="space-y-4">
                <Label className="flex items-center gap-2">
                  <Tag className="h-4 w-4" />
                  Tags
                </Label>

                <div className="flex gap-2">
                  <Input
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    placeholder="Add a tag"
                    onKeyPress={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault()
                        handleAddTag()
                      }
                    }}
                  />
                  <Button type="button" onClick={handleAddTag} variant="outline">
                    Add
                  </Button>
                </div>

                {formData.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {formData.tags.map((tag) => (
                      <Badge key={tag} variant="secondary" className="flex items-center gap-1">
                        {tag}
                        <button type="button" onClick={() => handleRemoveTag(tag)} className="ml-1 hover:text-red-600">
                          ×
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap gap-1">
                  <span className="text-xs text-gray-500 mr-2">Suggestions:</span>
                  {blogCategories.map((category) => (
                    <button
                      key={category}
                      type="button"
                      onClick={() => {
                        if (!formData.tags.includes(category)) {
                          setFormData((prev) => ({
                            ...prev,
                            tags: [...prev.tags, category],
                          }))
                        }
                      }}
                      className="text-xs text-blue-600 hover:text-blue-800 underline"
                    >
                      {category}
                    </button>
                  ))}
                </div>
              </div>

              {/* Settings */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="flex items-center gap-2">Published</Label>
                    <p className="text-sm text-gray-600">Make this post visible to the public</p>
                  </div>
                  <Switch
                    checked={formData.published}
                    onCheckedChange={(checked) => handleInputChange("published", checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="flex items-center gap-2">
                      <Star className="h-4 w-4" />
                      Featured
                    </Label>
                    <p className="text-sm text-gray-600">Highlight this post on your homepage</p>
                  </div>
                  <Switch
                    checked={formData.featured}
                    onCheckedChange={(checked) => handleInputChange("featured", checked)}
                  />
                </div>
              </div>
            </TabsContent>

            <TabsContent value="preview" className="space-y-6">
              <div className="prose max-w-none">
                <h1>{formData.title || "Blog Post Title"}</h1>
                {formData.featured_image && (
                  <img
                    src={formData.featured_image || "/placeholder.svg"}
                    alt="Featured"
                    className="w-full h-64 object-cover rounded-lg"
                  />
                )}
                {formData.excerpt && <p className="text-lg text-gray-600 italic">{formData.excerpt}</p>}
                <div dangerouslySetInnerHTML={{ __html: renderMarkdown(formData.content || "No content yet...") }} />
                {formData.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-6">
                    {formData.tags.map((tag) => (
                      <Badge key={tag} variant="secondary">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </TabsContent>
          </Tabs>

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
                  {editingPost ? "Update Post" : "Create Post"}
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// Blog Post Card Component
function BlogPostCard({
  post,
  onEdit,
  onDelete,
  onTogglePublished,
}: {
  post: BlogPost
  onEdit: (post: BlogPost) => void
  onDelete: (post: BlogPost) => void
  onTogglePublished: (post: BlogPost) => void
}) {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  }

  return (
    <Card className="group hover:shadow-lg transition-shadow duration-300">
      <div className="relative">
        {post.featured_image ? (
          <img
            src={post.featured_image || "/placeholder.svg"}
            alt={post.title}
            className="w-full h-48 object-cover rounded-t-lg"
          />
        ) : (
          <div className="w-full h-48 bg-gradient-to-br from-primary-custom to-accent-custom flex items-center justify-center rounded-t-lg">
            <FileText className="h-16 w-16 text-white" />
          </div>
        )}
        <div className="absolute top-4 left-4 flex gap-2">
          {post.featured && (
            <Badge className="bg-yellow-500 text-yellow-900">
              <Star className="h-3 w-3 mr-1" />
              Featured
            </Badge>
          )}
          <Badge className={post.published ? "bg-green-500 text-white" : "bg-gray-500 text-white"}>
            {post.published ? "Published" : "Draft"}
          </Badge>
        </div>
        <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
          <Button size="sm" variant="secondary" onClick={() => onEdit(post)}>
            <Edit className="h-3 w-3" />
          </Button>
          <Button
            size="sm"
            variant={post.published ? "outline" : "default"}
            onClick={() => onTogglePublished(post)}
            className={post.published ? "" : "bg-green-600 hover:bg-green-700 text-white"}
          >
            {post.published ? "" : ""}
            {post.published ? "" : ""}
          </Button>
          <Button size="sm" variant="destructive" onClick={() => onDelete(post)}>
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>
      </div>

      <CardHeader>
        <CardTitle className="text-xl line-clamp-2">{post.title}</CardTitle>
        <div className="flex items-center gap-4 text-sm text-gray-500">
          <div className="flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            {formatDate(post.created_at)}
          </div>
        </div>
        {post.excerpt && <p className="text-gray-600 text-sm line-clamp-3">{post.excerpt}</p>}
      </CardHeader>

      <CardContent>
        {post.tags && post.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-4">
            {post.tags.slice(0, 3).map((tag) => (
              <Badge key={tag} variant="secondary" className="text-xs">
                {tag}
              </Badge>
            ))}
            {post.tags.length > 3 && (
              <Badge variant="secondary" className="text-xs">
                +{post.tags.length - 3} more
              </Badge>
            )}
          </div>
        )}

        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => onEdit(post)}>
            <Edit className="h-3 w-3 mr-1" />
            Edit
          </Button>
          {post.published && (
            <Button variant="outline" size="sm" asChild>
              <a href={`/blog/${post.slug}`} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-3 w-3 mr-1" />
                View
              </a>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
