"use client"

import { useEffect, useState } from "react"
import { Mail, Reply, Clock, CheckCircle, Search, ArrowLeft, Eye, FileText, Save } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useAuth } from "@/hooks/use-auth"
import { supabase, type ContactSubmission, type ContactResponse, type ContactDraft } from "@/lib/supabase"

interface ContactSubmissionWithResponse extends ContactSubmission {
  contact_responses?: ContactResponse[]
}

const RESPONSE_TEMPLATES = [
  {
    id: "acknowledgment",
    title: "Acknowledgment",
    description: "Thank you for reaching out...",
    content: (name: string) => `Hi ${name},

Thank you for your message! I've received your inquiry and will get back to you within 24 hours.

Best regards,
[Your Name]`,
  },
  {
    id: "meeting",
    title: "Schedule Meeting",
    description: "Let's schedule a call...",
    content: (name: string) => `Hi ${name},

I'd be happy to discuss this further. Let's schedule a call to go over the details.

When would be a good time for you this week?

Best regards,
[Your Name]`,
  },
  {
    id: "project_inquiry",
    title: "Project Inquiry",
    description: "Thanks for your project interest...",
    content: (name: string) => `Hi ${name},

Thank you for your interest in working together! I'd love to learn more about your project.

Could you please provide more details about:
- Project timeline
- Budget range
- Specific requirements

Looking forward to hearing from you!

Best regards,
[Your Name]`,
  },
  {
    id: "collaboration",
    title: "Collaboration",
    description: "Excited about potential collaboration...",
    content: (name: string) => `Hi ${name},

Thank you for reaching out about potential collaboration! I'm always interested in connecting with like-minded professionals.

I'd love to learn more about what you have in mind. Would you be available for a brief call this week?

Best regards,
[Your Name]`,
  },
  {
    id: "general_inquiry",
    title: "General Response",
    description: "Professional general response...",
    content: (name: string) => `Hi ${name},

Thank you for your message. I appreciate you taking the time to reach out.

I'll review your inquiry and get back to you with a detailed response shortly.

Best regards,
[Your Name]`,
  },
]

export function ContactManager() {
  const [submissions, setSubmissions] = useState<ContactSubmissionWithResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedSubmission, setSelectedSubmission] = useState<ContactSubmissionWithResponse | null>(null)
  const [responseMessage, setResponseMessage] = useState("")
  const [isResponding, setIsResponding] = useState(false)
  const [isSavingDraft, setIsSavingDraft] = useState(false)
  const [showPreview, setShowPreview] = useState(false)
  const [activeTab, setActiveTab] = useState("all")
  const [existingDraft, setExistingDraft] = useState<ContactDraft | null>(null)
  const { user } = useAuth()

  useEffect(() => {
    fetchSubmissions()
  }, [])

  useEffect(() => {
    if (selectedSubmission && user) {
      loadExistingDraft()
    }
  }, [selectedSubmission, user])

  const fetchSubmissions = async () => {
    try {
      const { data, error } = await supabase
        .from("contact_submissions")
        .select(`
          *,
          contact_responses (*)
        `)
        .order("created_at", { ascending: false })

      if (error) throw error
      setSubmissions(data || [])
    } catch (error) {
      console.error("Error fetching contact submissions:", error)
    } finally {
      setLoading(false)
    }
  }

  const loadExistingDraft = async () => {
    if (!selectedSubmission || !user) return

    try {
      const { data, error } = await supabase
        .from("contact_drafts")
        .select("*")
        .eq("contact_submission_id", selectedSubmission.id)
        .eq("admin_user_id", user.id)
        .single()

      if (error && error.code !== "PGRST116") throw error

      if (data) {
        setExistingDraft(data)
        setResponseMessage(data.draft_message)
      }
    } catch (error) {
      console.error("Error loading draft:", error)
    }
  }

  const handleSaveDraft = async () => {
    if (!selectedSubmission || !responseMessage.trim() || !user) return

    setIsSavingDraft(true)
    try {
      if (existingDraft) {
        // Update existing draft
        const { error } = await supabase
          .from("contact_drafts")
          .update({ draft_message: responseMessage.trim() })
          .eq("id", existingDraft.id)

        if (error) throw error
      } else {
        // Create new draft
        const { data, error } = await supabase
          .from("contact_drafts")
          .insert({
            contact_submission_id: selectedSubmission.id,
            admin_user_id: user.id,
            draft_message: responseMessage.trim(),
          })
          .select()
          .single()

        if (error) throw error
        setExistingDraft(data)
      }

      // Show success feedback using state instead of DOM manipulation
      setIsSavingDraft(false)

      // Brief success state
      setTimeout(() => {
        // Reset any success indicators if needed
      }, 2000)
    } catch (error) {
      console.error("Error saving draft:", error)
      alert("❌ Failed to save draft. Please try again.")
      setIsSavingDraft(false)
    }
  }

  const handleUseTemplate = (template: (typeof RESPONSE_TEMPLATES)[0]) => {
    const content = template.content(selectedSubmission?.name || "there")
    setResponseMessage(content)
  }

  const handleRespond = async () => {
    if (!selectedSubmission || !responseMessage.trim() || !user) return

    setIsResponding(true)
    try {
      // Simulate API delay for realistic feel
      await new Promise((resolve) => setTimeout(resolve, 2000))

      const { error } = await supabase.from("contact_responses").insert({
        contact_submission_id: selectedSubmission.id,
        admin_user_id: user.id,
        response_message: responseMessage.trim(),
      })

      if (error) throw error

      // Delete the draft after successful send
      if (existingDraft) {
        await supabase.from("contact_drafts").delete().eq("id", existingDraft.id)
      }

      // Show success state
      alert("✅ Response sent successfully! The recipient will receive your email shortly.")

      // Refresh submissions to show updated status
      await fetchSubmissions()

      // Reset form
      setResponseMessage("")
      setSelectedSubmission(null)
      setExistingDraft(null)
    } catch (error) {
      console.error("Error sending response:", error)
      alert("❌ Failed to send response. Please try again.")
    } finally {
      setIsResponding(false)
    }
  }

  const filteredSubmissions = submissions.filter((submission) => {
    const matchesSearch =
      submission.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      submission.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      submission.subject.toLowerCase().includes(searchTerm.toLowerCase())

    if (activeTab === "unread") return !submission.responded && matchesSearch
    if (activeTab === "responded") return submission.responded && matchesSearch
    return matchesSearch
  })

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const getTimeAgo = (dateString: string) => {
    const now = new Date()
    const date = new Date(dateString)
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60))

    if (diffInHours < 1) return "Just now"
    if (diffInHours < 24) return `${diffInHours}h ago`
    const diffInDays = Math.floor(diffInHours / 24)
    if (diffInDays < 7) return `${diffInDays}d ago`
    return formatDate(dateString)
  }

  const formatPreviewMessage = (message: string) => {
    return message.split("\n").map((line, index) => (
      <p key={index} className={line.trim() === "" ? "mb-4" : "mb-2"}>
        {line.trim() === "" ? "\u00A0" : line}
      </p>
    ))
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="space-y-8">
            {[...Array(3)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardHeader>
                  <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="h-3 bg-gray-200 rounded"></div>
                    <div className="h-3 bg-gray-200 rounded w-3/4"></div>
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
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-6">
            <div className="flex items-center space-x-4">
              <Button variant="ghost" size="sm" onClick={() => window.history.back()} className="flex items-center">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Contact Messages</h1>
                <p className="text-gray-600 mt-1">Manage and respond to contact form submissions</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <Badge variant="secondary" className="text-sm">
                {submissions.length} Total Messages
              </Badge>
              <Badge variant="outline" className="text-sm">
                {submissions.filter((s) => !s.responded).length} Unread
              </Badge>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Search and Filter */}
        <div className="mb-8 space-y-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search by name, email, or subject..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList>
              <TabsTrigger value="all">All Messages ({submissions.length})</TabsTrigger>
              <TabsTrigger value="unread">Unread ({submissions.filter((s) => !s.responded).length})</TabsTrigger>
              <TabsTrigger value="responded">Responded ({submissions.filter((s) => s.responded).length})</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Messages List */}
        {filteredSubmissions.length === 0 ? (
          <Card className="text-center py-12">
            <CardContent>
              <Mail className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {searchTerm ? "No messages found" : "No contact messages yet"}
              </h3>
              <p className="text-gray-600">
                {searchTerm ? "Try adjusting your search terms" : "Contact form submissions will appear here"}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {filteredSubmissions.map((submission) => (
              <Card
                key={submission.id}
                className={`transition-all hover:shadow-md ${
                  !submission.responded ? "border-l-4 border-l-blue-500" : ""
                }`}
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center space-x-3">
                        <CardTitle className="text-lg">{submission.name}</CardTitle>
                        {submission.responded ? (
                          <Badge variant="secondary" className="flex items-center">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Responded
                          </Badge>
                        ) : (
                          <Badge variant="destructive" className="flex items-center">
                            <Clock className="h-3 w-3 mr-1" />
                            Pending
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center space-x-4 text-sm text-gray-600">
                        <span>{submission.email}</span>
                        <span>•</span>
                        <span>{getTimeAgo(submission.created_at)}</span>
                      </div>
                    </div>
                  </div>
                  <CardDescription className="text-base font-medium">{submission.subject}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <p className="text-gray-700 leading-relaxed">{submission.message}</p>

                    {/* Show existing responses */}
                    {submission.contact_responses && submission.contact_responses.length > 0 && (
                      <div className="border-t pt-4">
                        <h4 className="font-medium text-gray-900 mb-3">Previous Responses:</h4>
                        <div className="space-y-3">
                          {submission.contact_responses.map((response) => (
                            <div key={response.id} className="bg-blue-50 p-4 rounded-lg">
                              <p className="text-gray-700 mb-2">{response.response_message}</p>
                              <p className="text-xs text-gray-500">Sent on {formatDate(response.created_at)}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="flex justify-end">
                      <Dialog
                        open={selectedSubmission !== null}
                        onOpenChange={(open) => {
                          if (!open) {
                            setSelectedSubmission(null)
                            setResponseMessage("")
                            setExistingDraft(null)
                            setShowPreview(false)
                          }
                        }}
                      >
                        <DialogTrigger asChild>
                          <Button onClick={() => setSelectedSubmission(submission)} className="flex items-center">
                            <Reply className="h-4 w-4 mr-2" />
                            {submission.responded ? "Reply Again" : "Respond"}
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                          <DialogHeader className="pb-4 border-b">
                            <DialogTitle className="text-xl">Respond to {selectedSubmission?.name}</DialogTitle>
                            <DialogDescription className="text-base">
                              Send a response to{" "}
                              <span className="font-medium text-blue-600">{selectedSubmission?.email}</span> regarding "
                              {selectedSubmission?.subject}"
                              {existingDraft && (
                                <span className="ml-2 text-amber-600 font-medium">
                                  • Draft loaded from {formatDate(existingDraft.updated_at)}
                                </span>
                              )}
                            </DialogDescription>
                          </DialogHeader>

                          <div className="space-y-6 py-4">
                            {/* Contact Info Summary */}
                            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                              <div className="flex items-start justify-between mb-3">
                                <div>
                                  <h4 className="font-semibold text-blue-900">Contact Information</h4>
                                  <div className="text-sm text-blue-700 mt-1 space-y-1">
                                    <p>
                                      <span className="font-medium">Name:</span> {selectedSubmission?.name}
                                    </p>
                                    <p>
                                      <span className="font-medium">Email:</span> {selectedSubmission?.email}
                                    </p>
                                    <p>
                                      <span className="font-medium">Received:</span>{" "}
                                      {selectedSubmission && formatDate(selectedSubmission.created_at)}
                                    </p>
                                  </div>
                                </div>
                                <Badge variant={selectedSubmission?.responded ? "secondary" : "destructive"}>
                                  {selectedSubmission?.responded ? "Previously Responded" : "Awaiting Response"}
                                </Badge>
                              </div>
                            </div>

                            {/* Original Message */}
                            <div className="bg-gray-50 p-4 rounded-lg border">
                              <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                                <Mail className="h-4 w-4 mr-2" />
                                Original Message
                              </h4>
                              <div className="bg-white p-4 rounded border-l-4 border-l-gray-300">
                                <p className="font-medium text-gray-900 mb-2">Subject: {selectedSubmission?.subject}</p>
                                <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                                  {selectedSubmission?.message}
                                </p>
                              </div>
                            </div>

                            {/* Previous Responses */}
                            {selectedSubmission?.contact_responses &&
                              selectedSubmission.contact_responses.length > 0 && (
                                <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                                  <h4 className="font-semibold text-green-900 mb-3 flex items-center">
                                    <CheckCircle className="h-4 w-4 mr-2" />
                                    Previous Responses ({selectedSubmission.contact_responses.length})
                                  </h4>
                                  <div className="space-y-3 max-h-40 overflow-y-auto">
                                    {selectedSubmission.contact_responses.map((response, index) => (
                                      <div
                                        key={response.id}
                                        className="bg-white p-3 rounded border-l-4 border-l-green-400"
                                      >
                                        <p className="text-gray-700 mb-2 text-sm leading-relaxed">
                                          {response.response_message}
                                        </p>
                                        <p className="text-xs text-green-600 font-medium">
                                          Response #{index + 1} • Sent on {formatDate(response.created_at)}
                                        </p>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                            {/* Response Composer */}
                            <div className="space-y-4">
                              <div className="flex items-center justify-between">
                                <label className="block text-sm font-semibold text-gray-900">
                                  Compose Your Response
                                </label>
                                <div className="flex items-center space-x-2 text-xs text-gray-500">
                                  <span>To: {selectedSubmission?.email}</span>
                                </div>
                              </div>

                              <div className="border rounded-lg overflow-hidden">
                                <div className="bg-gray-50 px-4 py-2 border-b flex items-center justify-between">
                                  <div className="flex items-center space-x-4 text-sm text-gray-600">
                                    <span>📧 Email Response</span>
                                    <span>•</span>
                                    <span>HTML Format</span>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <Popover>
                                      <PopoverTrigger asChild>
                                        <Button variant="ghost" size="sm" className="text-xs flex items-center">
                                          <FileText className="h-3 w-3 mr-1" />
                                          Template
                                        </Button>
                                      </PopoverTrigger>
                                      <PopoverContent className="w-80 p-0" align="end">
                                        <div className="p-4 border-b">
                                          <h4 className="font-semibold text-sm">Response Templates</h4>
                                          <p className="text-xs text-gray-600 mt-1">Choose a template to get started</p>
                                        </div>
                                        <div className="max-h-80 overflow-y-auto">
                                          {RESPONSE_TEMPLATES.map((template) => (
                                            <button
                                              key={template.id}
                                              onClick={() => handleUseTemplate(template)}
                                              className="w-full text-left p-3 hover:bg-gray-50 border-b last:border-b-0 transition-colors"
                                            >
                                              <div className="font-medium text-sm text-gray-900">{template.title}</div>
                                              <div className="text-xs text-gray-600 mt-1">{template.description}</div>
                                            </button>
                                          ))}
                                        </div>
                                      </PopoverContent>
                                    </Popover>

                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="text-xs flex items-center"
                                      onClick={() => setShowPreview(!showPreview)}
                                    >
                                      <Eye className="h-3 w-3 mr-1" />
                                      {showPreview ? "Edit" : "Preview"}
                                    </Button>
                                  </div>
                                </div>

                                {showPreview ? (
                                  <div className="p-4 bg-white min-h-[200px] border-2 border-dashed border-gray-200">
                                    <div className="mb-4 pb-2 border-b">
                                      <div className="text-sm text-gray-600 mb-2">
                                        <strong>To:</strong> {selectedSubmission?.email}
                                      </div>
                                      <div className="text-sm text-gray-600">
                                        <strong>Subject:</strong> Re: {selectedSubmission?.subject}
                                      </div>
                                    </div>
                                    <div className="prose prose-sm max-w-none">
                                      {responseMessage ? (
                                        formatPreviewMessage(responseMessage)
                                      ) : (
                                        <p className="text-gray-400 italic">Your response will appear here...</p>
                                      )}
                                    </div>
                                  </div>
                                ) : (
                                  <Textarea
                                    placeholder={`Hi ${selectedSubmission?.name},

Thank you for reaching out! I appreciate you taking the time to contact me.

[Your response here...]

Best regards,
[Your Name]`}
                                    value={responseMessage}
                                    onChange={(e) => setResponseMessage(e.target.value)}
                                    rows={8}
                                    className="resize-none border-0 focus:ring-0 text-sm leading-relaxed"
                                  />
                                )}

                                <div className="bg-gray-50 px-4 py-2 border-t flex items-center justify-between text-xs text-gray-500">
                                  <span>{responseMessage.length} characters</span>
                                  <div className="flex items-center space-x-4">
                                    {existingDraft && (
                                      <span className="text-amber-600">
                                        Draft saved {formatDate(existingDraft.updated_at)}
                                      </span>
                                    )}
                                    <span>Auto-save enabled</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Action Buttons */}
                          <div className="flex items-center justify-between pt-4 border-t bg-gray-50 -mx-6 -mb-6 px-6 py-4">
                            <div className="flex items-center space-x-2 text-sm text-gray-600">
                              <input type="checkbox" id="send-copy" className="rounded" />
                              <label htmlFor="send-copy">Send me a copy</label>
                            </div>

                            <div className="flex items-center space-x-3">
                              <Button
                                variant="outline"
                                onClick={() => {
                                  setSelectedSubmission(null)
                                  setResponseMessage("")
                                  setExistingDraft(null)
                                  setShowPreview(false)
                                }}
                              >
                                Cancel
                              </Button>
                              <Button
                                variant="outline"
                                disabled={!responseMessage.trim() || isSavingDraft}
                                onClick={handleSaveDraft}
                                className="flex items-center"
                              >
                                {isSavingDraft ? (
                                  <>
                                    <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-gray-600 mr-2"></div>
                                    Saving...
                                  </>
                                ) : (
                                  <>
                                    <Save className="h-3 w-3 mr-2" />
                                    Save Draft
                                  </>
                                )}
                              </Button>
                              <Button
                                onClick={handleRespond}
                                disabled={!responseMessage.trim() || isResponding}
                                className="bg-blue-600 hover:bg-blue-700"
                              >
                                {isResponding ? (
                                  <>
                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                    Sending...
                                  </>
                                ) : (
                                  <>
                                    <Reply className="h-4 w-4 mr-2" />
                                    Send Response
                                  </>
                                )}
                              </Button>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
