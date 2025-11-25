"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { Calendar, Clock, ArrowLeft, Share2, TagIcon, User } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { supabase, type BlogPost, type Profile } from "@/lib/supabase"

export default function BlogPostPage() {
  const params = useParams()
  const router = useRouter()
  const slug = params.slug as string

  const [post, setPost] = useState<BlogPost | null>(null)
  const [author, setAuthor] = useState<Profile | null>(null)
  const [relatedPosts, setRelatedPosts] = useState<BlogPost[]>([])
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    if (slug) {
      fetchPost()
    }
  }, [slug])

  const fetchPost = async () => {
    try {
      // Fetch the blog post
      const { data: postData, error: postError } = await supabase
        .from("blog_posts")
        .select("*")
        .eq("slug", slug)
        .eq("published", true)
        .single()

      if (postError || !postData) {
        setNotFound(true)
        setLoading(false)
        return
      }

      setPost(postData)

      // Fetch author profile
      const { data: authorData } = await supabase.from("profiles").select("*").eq("id", postData.user_id).single()

      if (authorData) {
        setAuthor(authorData)
      }

      // Fetch related posts (same tags, excluding current post)
      if (postData.tags && postData.tags.length > 0) {
        const { data: relatedData } = await supabase
          .from("blog_posts")
          .select("*")
          .eq("published", true)
          .neq("id", postData.id)
          .overlaps("tags", postData.tags)
          .limit(3)

        setRelatedPosts(relatedData || [])
      }
    } catch (error) {
      console.error("Error fetching blog post:", error)
      setNotFound(true)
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

  const estimateReadingTime = (content: string) => {
    const wordsPerMinute = 200
    const wordCount = content?.split(/\s+/).length || 0
    const readingTime = Math.ceil(wordCount / wordsPerMinute)
    return readingTime
  }

  const renderMarkdown = (content: string) => {
    // Enhanced markdown rendering
    return content
      .replace(/^# (.*$)/gim, '<h1 class="text-4xl font-bold text-gray-900 mb-6 mt-8">$1</h1>')
      .replace(/^## (.*$)/gim, '<h2 class="text-3xl font-bold text-gray-900 mb-4 mt-6">$1</h2>')
      .replace(/^### (.*$)/gim, '<h3 class="text-2xl font-bold text-gray-900 mb-3 mt-5">$1</h3>')
      .replace(/^#### (.*$)/gim, '<h4 class="text-xl font-bold text-gray-900 mb-2 mt-4">$1</h4>')
      .replace(/\*\*(.*?)\*\*/gim, '<strong class="font-semibold">$1</strong>')
      .replace(/\*(.*?)\*/gim, '<em class="italic">$1</em>')
      .replace(/`(.*?)`/gim, '<code class="bg-gray-100 px-2 py-1 rounded text-sm font-mono">$1</code>')
      .replace(
        /```([\s\S]*?)```/gim,
        '<pre class="bg-gray-100 p-4 rounded-lg overflow-x-auto my-4"><code class="text-sm">$1</code></pre>',
      )
      .replace(/^\* (.*$)/gim, '<li class="ml-4">$1</li>')
      .replace(/^\d+\. (.*$)/gim, '<li class="ml-4">$1</li>')
      .replace(
        /\[([^\]]+)\]$$([^)]+)$$/gim,
        '<a href="$2" class="text-primary-custom hover:underline" target="_blank" rel="noopener noreferrer">$1</a>',
      )
      .replace(/\n\n/gim, '</p><p class="mb-4 text-gray-700 leading-relaxed">')
      .replace(/\n/gim, "<br>")
  }

  const handleShare = async () => {
    if (post) {
      const shareData = {
        title: post.title,
        text: post.excerpt || post.title,
        url: window.location.href,
      }

      if (navigator.share) {
        try {
          await navigator.share(shareData)
        } catch (error) {
          // User cancelled or error occurred, fallback to clipboard
          if (error.name !== "AbortError") {
            await copyToClipboard()
          }
        }
      } else {
        // Fallback to copying URL
        await copyToClipboard()
      }
    }
  }

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      // You could add a toast notification here
      console.log("URL copied to clipboard")
    } catch (error) {
      // Final fallback - create a temporary input element
      const textArea = document.createElement("textarea")
      textArea.value = window.location.href
      document.body.appendChild(textArea)
      textArea.select()
      document.execCommand("copy")
      document.body.removeChild(textArea)
      console.log("URL copied to clipboard (fallback)")
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-300 rounded w-1/4 mb-8"></div>
            <div className="h-12 bg-gray-300 rounded w-3/4 mb-4"></div>
            <div className="h-6 bg-gray-300 rounded w-1/2 mb-8"></div>
            <div className="h-64 bg-gray-300 rounded mb-8"></div>
            <div className="space-y-4">
              {[...Array(10)].map((_, i) => (
                <div key={i} className="h-4 bg-gray-300 rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (notFound || !post) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Post Not Found</h1>
          <p className="text-xl text-gray-600 mb-8">
            The blog post you're looking for doesn't exist or has been removed.
          </p>
          <Button asChild className="bg-primary-custom hover:bg-primary-custom/90">
            <Link href="/blog">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Blog
            </Link>
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation */}
      <div className="bg-white border-b">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <Button variant="ghost" asChild>
            <Link href="/blog">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Blog
            </Link>
          </Button>
        </div>
      </div>

      {/* Article */}
      <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Header */}
        <header className="mb-12">
          <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-6 leading-tight">{post.title}</h1>

          {post.excerpt && <p className="text-xl text-gray-600 mb-8 leading-relaxed">{post.excerpt}</p>}

          {/* Meta Information */}
          <div className="flex flex-wrap items-center gap-6 text-gray-500 mb-8">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              <span>{formatDate(post.created_at)}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              <span>{estimateReadingTime(post.content || "")} min read</span>
            </div>
            <Button variant="ghost" size="sm" onClick={handleShare}>
              <Share2 className="h-4 w-4 mr-2" />
              Share
            </Button>
          </div>

          {/* Author */}
          {author && (
            <div className="flex items-center gap-4 p-4 bg-white rounded-lg border mb-8">
              <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-gray-200">
                {author.profile_photo ? (
                  <Image
                    src={author.profile_photo || "/placeholder.svg"}
                    alt={author.name}
                    width={48}
                    height={48}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-primary-custom to-accent-custom flex items-center justify-center">
                    <User className="h-6 w-6 text-white" />
                  </div>
                )}
              </div>
              <div>
                <p className="font-medium text-gray-900">{author.name}</p>
                {author.title && <p className="text-sm text-gray-600">{author.title}</p>}
              </div>
            </div>
          )}

          {/* Tags */}
          {post.tags && post.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-8">
              <TagIcon className="h-4 w-4 text-gray-500 mt-1" />
              {post.tags.map((tag) => (
                <Badge key={tag} variant="secondary">
                  {tag}
                </Badge>
              ))}
            </div>
          )}

          {/* Featured Image */}
          {post.featured_image && (
            <div className="mb-12">
              <Image
                src={post.featured_image || "/placeholder.svg"}
                alt={post.title}
                width={800}
                height={400}
                className="w-full h-96 object-cover rounded-lg shadow-lg"
              />
            </div>
          )}
        </header>

        {/* Content */}
        <div className="prose prose-lg max-w-none">
          <div
            className="text-gray-700 leading-relaxed"
            dangerouslySetInnerHTML={{
              __html: `<p class="mb-4 text-gray-700 leading-relaxed">${renderMarkdown(post.content || "")}</p>`,
            }}
          />
        </div>

        {/* Footer */}
        <footer className="mt-16 pt-8 border-t">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-gray-500">
              <span>Published on {formatDate(post.created_at)}</span>
              {post.updated_at !== post.created_at && <span>• Updated on {formatDate(post.updated_at)}</span>}
            </div>
            <Button variant="outline" onClick={handleShare}>
              <Share2 className="h-4 w-4 mr-2" />
              Share this post
            </Button>
          </div>
        </footer>
      </article>

      {/* Related Posts */}
      {relatedPosts.length > 0 && (
        <section className="bg-white py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-3xl font-bold text-gray-900 mb-8">Related Posts</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {relatedPosts.map((relatedPost) => (
                <RelatedPostCard key={relatedPost.id} post={relatedPost} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Call to Action */}
      <section className="bg-gray-100 py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">Enjoyed this post?</h2>
          <p className="text-xl text-gray-600 mb-8">Check out more articles on my blog or get in touch!</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button asChild size="lg" className="bg-primary-custom hover:bg-primary-custom/90">
              <Link href="/blog">Read More Posts</Link>
            </Button>
            <Button variant="outline" size="lg" asChild>
              <Link href="/#contact">Get In Touch</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}

// Related Post Card Component
function RelatedPostCard({ post }: { post: BlogPost }) {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  }

  const estimateReadingTime = (content: string) => {
    const wordsPerMinute = 200
    const wordCount = content?.split(/\s+/).length || 0
    const readingTime = Math.ceil(wordCount / wordsPerMinute)
    return readingTime
  }

  return (
    <Card className="group hover:shadow-lg transition-shadow duration-300">
      <div className="relative overflow-hidden rounded-t-lg">
        {post.featured_image ? (
          <Image
            src={post.featured_image || "/placeholder.svg"}
            alt={post.title}
            width={400}
            height={200}
            className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-48 bg-gradient-to-br from-primary-custom to-accent-custom flex items-center justify-center">
            <span className="text-white text-4xl font-bold">{post.title.charAt(0)}</span>
          </div>
        )}
      </div>

      <CardHeader>
        <CardTitle className="text-lg group-hover:text-primary-custom transition-colors line-clamp-2">
          <Link href={`/blog/${post.slug}`}>{post.title}</Link>
        </CardTitle>

        <div className="flex items-center gap-4 text-sm text-gray-500">
          <div className="flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            {formatDate(post.created_at)}
          </div>
          <div className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {estimateReadingTime(post.content || "")} min
          </div>
        </div>

        {post.excerpt && <p className="text-gray-600 text-sm line-clamp-2">{post.excerpt}</p>}
      </CardHeader>

      <CardContent>
        <Button
          variant="outline"
          size="sm"
          asChild
          className="border-primary-custom text-primary-custom hover:bg-primary-custom hover:text-white"
        >
          <Link href={`/blog/${post.slug}`}>Read More</Link>
        </Button>
      </CardContent>
    </Card>
  )
}
