"use client"

import { useEffect, useState } from "react"
import { Calendar, MapPin, ExternalLink, Clock, Users, Mic } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { supabase, type Event } from "@/lib/supabase"

const eventTypes = [
  { value: "hosted", label: "Hosted", icon: Users, color: "bg-blue-500" },
  { value: "attended", label: "Attended", icon: Calendar, color: "bg-green-500" },
  { value: "speaking", label: "Speaking", icon: Mic, color: "bg-purple-500" },
] as const

export function EventsSection() {
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchEvents()
  }, [])

  const fetchEvents = async () => {
    try {
      const { data, error } = await supabase
        .from("events")
        .select("*")
        .order("event_date", { ascending: false })
        .limit(6)

      if (error) {
        console.error("Error fetching events:", error)
        return
      }

      setEvents(data || [])
    } catch (error) {
      console.error("Error fetching events:", error)
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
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
      <section id="events" className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">Events & Speaking</h2>
            <div className="w-20 h-1 bg-primary-custom mx-auto"></div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardHeader>
                  <div className="h-4 bg-gray-300 rounded-xl w-3/4"></div>
                  <div className="h-3 bg-gray-300 rounded-xl w-1/2"></div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="h-3 bg-gray-300 rounded-xl"></div>
                    <div className="h-3 bg-gray-300 rounded-xl w-5/6"></div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>
    )
  }

  return (
    <section id="events" className="py-20 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">Events & Speaking</h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Conferences, workshops, and events where I've shared knowledge and connected with the community.
          </p>
          <div className="w-20 h-1 bg-primary-custom mx-auto mt-8"></div>
        </div>

        {events.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-600">No events to display yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {events.map((event) => {
              const typeConfig = getEventTypeConfig(event.event_type)
              const upcoming = isUpcoming(event.event_date || "")

              return (
                <Card
                  key={event.id}
                  className={`group hover:shadow-lg transition-shadow duration-300 ${
                    upcoming ? "ring-2 ring-primary-custom/20" : ""
                  }`}
                >
                  <CardHeader>
                    <div className="flex items-center gap-2 mb-2">
                      <Badge className={`${typeConfig.color} text-white`}>
                        <typeConfig.icon className="h-3 w-3 mr-1" />
                        {typeConfig.label}
                      </Badge>
                      {event.featured && <Badge className="bg-yellow-500 text-yellow-900">Featured</Badge>}
                      {upcoming && (
                        <Badge className="bg-blue-500 text-white">
                          <Clock className="h-3 w-3 mr-1" />
                          Upcoming
                        </Badge>
                      )}
                    </div>

                    <CardTitle className="text-xl group-hover:text-primary-custom transition-colors">
                      {event.title}
                    </CardTitle>

                    <div className="flex items-center gap-4 text-sm text-gray-500">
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

                    {event.description && (
                      <CardDescription className="text-gray-600 line-clamp-2">{event.description}</CardDescription>
                    )}
                  </CardHeader>

                  {event.event_url && (
                    <CardContent>
                      <Button
                        variant="outline"
                        size="sm"
                        asChild
                        className="border-primary-custom text-primary-custom hover:bg-primary-custom hover:text-white"
                      >
                        <a href={event.event_url} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="h-3 w-3 mr-1" />
                          View Event
                        </a>
                      </Button>
                    </CardContent>
                  )}
                </Card>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
