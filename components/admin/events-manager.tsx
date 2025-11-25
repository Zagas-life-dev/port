"use client"

import { useState, useEffect } from "react"
import {
  Plus,
  Edit,
  Trash2,
  Save,
  Loader2,
  Calendar,
  MapPin,
  ExternalLink,
  Star,
  Clock,
  Users,
  Mic,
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
import { supabase, type Event } from "@/lib/supabase"
import { useAuth } from "@/hooks/use-auth"

interface EventFormData {
  title: string
  description: string
  event_date: string
  location: string
  event_url: string
  event_type: "hosted" | "attended" | "speaking"
  featured: boolean
}

const defaultFormData: EventFormData = {
  title: "",
  description: "",
  event_date: "",
  location: "",
  event_url: "",
  event_type: "attended",
  featured: false,
}

const eventTypes = [
  { value: "hosted", label: "Hosted", icon: Users, color: "bg-blue-500" },
  { value: "attended", label: "Attended", icon: Calendar, color: "bg-green-500" },
  { value: "speaking", label: "Speaking", icon: Mic, color: "bg-purple-500" },
] as const

export function EventsManager() {
  const { user } = useAuth()
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [success, setSuccess] = useState("")
  const [error, setError] = useState("")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingEvent, setEditingEvent] = useState<Event | null>(null)
  const [formData, setFormData] = useState<EventFormData>(defaultFormData)

  useEffect(() => {
    if (user) {
      fetchEvents()
    }
  }, [user])

  const fetchEvents = async () => {
    try {
      const { data, error } = await supabase
        .from("events")
        .select("*")
        .eq("user_id", user?.id)
        .order("event_date", { ascending: false })

      if (error) throw error

      setEvents(data || [])
    } catch (error) {
      console.error("Error fetching events:", error)
      setError("Failed to load events")
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (field: keyof EventFormData, value: string | boolean) => {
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
      if (!formData.title.trim()) {
        throw new Error("Event title is required")
      }

      if (!formData.event_date) {
        throw new Error("Event date is required")
      }

      const eventData = {
        user_id: user.id,
        title: formData.title.trim(),
        description: formData.description.trim(),
        event_date: new Date(formData.event_date).toISOString(),
        location: formData.location.trim(),
        event_url: formData.event_url.trim(),
        event_type: formData.event_type,
        featured: formData.featured,
      }

      if (editingEvent) {
        // Update existing event
        const { error } = await supabase.from("events").update(eventData).eq("id", editingEvent.id)

        if (error) throw error
        setSuccess("Event updated successfully!")
      } else {
        // Create new event
        const { error } = await supabase.from("events").insert([eventData])

        if (error) throw error
        setSuccess("Event created successfully!")
      }

      // Reset form and close dialog
      setFormData(defaultFormData)
      setEditingEvent(null)
      setIsDialogOpen(false)

      // Refresh events
      await fetchEvents()

      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(""), 3000)
    } catch (error: any) {
      console.error("Error saving event:", error)
      setError(error.message || "Failed to save event")
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = (event: Event) => {
    setEditingEvent(event)
    setFormData({
      title: event.title,
      description: event.description || "",
      event_date: event.event_date ? new Date(event.event_date).toISOString().slice(0, 16) : "",
      location: event.location || "",
      event_url: event.event_url || "",
      event_type: event.event_type,
      featured: event.featured,
    })
    setIsDialogOpen(true)
  }

  const handleDelete = async (event: Event) => {
    if (!confirm(`Are you sure you want to delete "${event.title}"?`)) return

    try {
      const { error } = await supabase.from("events").delete().eq("id", event.id)

      if (error) throw error

      setSuccess("Event deleted successfully!")
      await fetchEvents()
      setTimeout(() => setSuccess(""), 3000)
    } catch (error: any) {
      console.error("Error deleting event:", error)
      setError(error.message || "Failed to delete event")
    }
  }

  const handleNewEvent = () => {
    setEditingEvent(null)
    setFormData(defaultFormData)
    setIsDialogOpen(true)
  }

  const handleCloseDialog = () => {
    setIsDialogOpen(false)
    setEditingEvent(null)
    setFormData(defaultFormData)
    setError("")
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  }

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const isUpcoming = (dateString: string) => {
    return new Date(dateString) > new Date()
  }

  const getEventTypeConfig = (type: string) => {
    return eventTypes.find((t) => t.value === type) || eventTypes[1]
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex items-center gap-2">
          <Loader2 className="h-6 w-6 animate-spin" />
          <span>Loading events...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Events Management</h1>
          <p className="text-gray-600 mt-2">Manage your events, speaking engagements, and conference attendance</p>
        </div>
        <Button onClick={handleNewEvent} size="lg" className="bg-primary-custom hover:bg-primary-custom/90">
          <Plus className="h-4 w-4 mr-2" />
          Add Event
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

      {/* Events List */}
      <div className="space-y-6">
        {events.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <Calendar className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No events yet</h3>
              <p className="text-gray-600 mb-4">Start building your event history by adding your first event.</p>
              <Button onClick={handleNewEvent} className="bg-primary-custom hover:bg-primary-custom/90">
                <Plus className="h-4 w-4 mr-2" />
                Add Your First Event
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {/* Upcoming Events */}
            {events.filter((event) => isUpcoming(event.event_date || "")).length > 0 && (
              <div>
                <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <Clock className="h-5 w-5 text-primary-custom" />
                  Upcoming Events
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {events
                    .filter((event) => isUpcoming(event.event_date || ""))
                    .map((event) => (
                      <EventCard
                        key={event.id}
                        event={event}
                        onEdit={handleEdit}
                        onDelete={handleDelete}
                        isUpcoming={true}
                      />
                    ))}
                </div>
              </div>
            )}

            {/* Past Events */}
            {events.filter((event) => !isUpcoming(event.event_date || "")).length > 0 && (
              <div>
                <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-gray-500" />
                  Past Events
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {events
                    .filter((event) => !isUpcoming(event.event_date || ""))
                    .map((event) => (
                      <EventCard
                        key={event.id}
                        event={event}
                        onEdit={handleEdit}
                        onDelete={handleDelete}
                        isUpcoming={false}
                      />
                    ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Event Form Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingEvent ? "Edit Event" : "Add New Event"}</DialogTitle>
            <DialogDescription>
              {editingEvent ? "Update your event information" : "Add a new event to your timeline"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            {/* Basic Information */}
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Event Title *</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => handleInputChange("title", e.target.value)}
                  placeholder="React Conference 2024"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => handleInputChange("description", e.target.value)}
                  placeholder="Describe the event, your role, key takeaways, or what you presented..."
                  rows={3}
                  className="resize-none"
                />
              </div>
            </div>

            {/* Event Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="event_date">Event Date & Time *</Label>
                <Input
                  id="event_date"
                  type="datetime-local"
                  value={formData.event_date}
                  onChange={(e) => handleInputChange("event_date", e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="event_type">Event Type *</Label>
                <Select
                  value={formData.event_type}
                  onValueChange={(value) => handleInputChange("event_type", value as EventFormData["event_type"])}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {eventTypes.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        <div className="flex items-center gap-2">
                          <type.icon className="h-4 w-4" />
                          {type.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Location and URL */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="location" className="flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  Location
                </Label>
                <Input
                  id="location"
                  value={formData.location}
                  onChange={(e) => handleInputChange("location", e.target.value)}
                  placeholder="San Francisco, CA or Virtual"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="event_url" className="flex items-center gap-2">
                  <ExternalLink className="h-4 w-4" />
                  Event URL
                </Label>
                <Input
                  id="event_url"
                  type="url"
                  value={formData.event_url}
                  onChange={(e) => handleInputChange("event_url", e.target.value)}
                  placeholder="https://conference.com/event"
                />
              </div>
            </div>

            {/* Settings */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="flex items-center gap-2">
                    <Star className="h-4 w-4" />
                    Featured Event
                  </Label>
                  <p className="text-sm text-gray-600">Highlight this event on your portfolio</p>
                </div>
                <Switch
                  checked={formData.featured}
                  onCheckedChange={(checked) => handleInputChange("featured", checked)}
                />
              </div>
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
                  {editingEvent ? "Update Event" : "Create Event"}
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// Event Card Component
function EventCard({
  event,
  onEdit,
  onDelete,
  isUpcoming,
}: {
  event: Event
  onEdit: (event: Event) => void
  onDelete: (event: Event) => void
  isUpcoming: boolean
}) {
  const typeConfig = eventTypes.find((t) => t.value === event.event_type) || eventTypes[1]

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  return (
    <Card
      className={`group hover:shadow-lg transition-shadow duration-300 ${isUpcoming ? "ring-2 ring-primary-custom/20" : ""}`}
    >
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <Badge className={`${typeConfig.color} text-white`}>
                <typeConfig.icon className="h-3 w-3 mr-1" />
                {typeConfig.label}
              </Badge>
              {event.featured && (
                <Badge className="bg-yellow-500 text-yellow-900">
                  <Star className="h-3 w-3 mr-1" />
                  Featured
                </Badge>
              )}
              {isUpcoming && <Badge className="bg-blue-500 text-white">Upcoming</Badge>}
            </div>
            <CardTitle className="text-lg">{event.title}</CardTitle>
            <div className="flex items-center gap-4 text-sm text-gray-500 mt-2">
              <div className="flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                {event.event_date && formatDate(event.event_date)}
              </div>
              {event.location && (
                <div className="flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {event.location}
                </div>
              )}
            </div>
          </div>
          <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
            <Button size="sm" variant="secondary" onClick={() => onEdit(event)}>
              <Edit className="h-3 w-3" />
            </Button>
            <Button size="sm" variant="destructive" onClick={() => onDelete(event)}>
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        </div>
      </CardHeader>

      {(event.description || event.event_url) && (
        <CardContent>
          {event.description && <p className="text-gray-700 text-sm mb-3 line-clamp-2">{event.description}</p>}
          {event.event_url && (
            <Button variant="outline" size="sm" asChild>
              <a href={event.event_url} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-3 w-3 mr-1" />
                View Event
              </a>
            </Button>
          )}
        </CardContent>
      )}
    </Card>
  )
}
