"use client"

import { useEffect, useState } from "react"
import { Calendar } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { supabase, type Experience } from "@/lib/supabase"

export function ExperienceSection() {
  const [experience, setExperience] = useState<Experience[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchExperience()
  }, [])

  const fetchExperience = async () => {
    try {
      const { data, error } = await supabase.from("experience").select("*").order("order_index", { ascending: true })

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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
    })
  }

  if (loading) {
    return (
      <section id="experience" className="py-20 bg-gray-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">Work Experience</h2>
            <div className="w-20 h-1 bg-primary-custom mx-auto"></div>
          </div>
          <div className="space-y-8">
            {[...Array(3)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardHeader>
                  <div className="h-6 bg-gray-300 rounded-xl w-3/4"></div>
                  <div className="h-4 bg-gray-300 rounded-xl w-1/2"></div>
                  <div className="h-3 bg-gray-300 rounded-xl w-1/4"></div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="h-3 bg-gray-300 rounded-xl"></div>
                    <div className="h-3 bg-gray-300 rounded-xl w-5/6"></div>
                    <div className="h-3 bg-gray-300 rounded-xl w-4/6"></div>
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
    <section id="experience" className="py-20 bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">Work Experience</h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            My professional journey and the roles that have shaped my career.
          </p>
          <div className="w-20 h-1 bg-primary-custom mx-auto mt-8"></div>
        </div>

        {experience.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-600">No experience to display yet.</p>
          </div>
        ) : (
          <div className="space-y-8">
            {experience.map((exp, index) => (
              <Card key={exp.id} className="hover:shadow-lg transition-shadow duration-300">
                <CardHeader>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                      <CardTitle className="text-xl text-gray-900">{exp.role}</CardTitle>
                      <CardDescription className="text-lg font-medium text-primary-custom">
                        {exp.organization}
                      </CardDescription>
                    </div>
                    <div className="flex flex-col sm:items-end gap-2">
                      <div className="flex items-center text-gray-500">
                        <Calendar className="h-4 w-4 mr-2" />
                        <span className="text-sm">
                          {exp.start_date && formatDate(exp.start_date)} -{" "}
                          {exp.current ? "Present" : exp.end_date ? formatDate(exp.end_date) : "Present"}
                        </span>
                      </div>
                      {exp.current && <Badge className="w-fit bg-accent-custom text-white">Current Role</Badge>}
                    </div>
                  </div>
                </CardHeader>

                {exp.description && (
                  <CardContent>
                    <p className="text-gray-700 leading-relaxed">{exp.description}</p>
                  </CardContent>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
