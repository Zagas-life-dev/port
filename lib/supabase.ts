import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Types for our database tables
export interface Profile {
  id: string
  name: string
  title?: string
  bio?: string
  profile_photo?: string
  email?: string
  phone?: string
  location?: string
  social_links?: Record<string, string>
  created_at: string
  updated_at: string
}

export interface Project {
  id: string
  user_id: string
  title: string
  description?: string
  image_url?: string
  project_url?: string
  github_url?: string
  technologies?: string[]
  featured: boolean
  order_index: number
  created_at: string
  updated_at: string
}

export interface Skill {
  id: string
  user_id: string
  name: string
  category?: string
  proficiency: number
  order_index: number
  created_at: string
}

export interface Experience {
  id: string
  user_id: string
  role: string
  organization: string
  description?: string
  start_date?: string
  end_date?: string
  current: boolean
  order_index: number
  created_at: string
}

export interface Event {
  id: string
  user_id: string
  title: string
  description?: string
  event_date?: string
  location?: string
  event_url?: string
  event_type: "hosted" | "attended" | "speaking"
  featured: boolean
  created_at: string
}

export interface BlogPost {
  id: string
  user_id: string
  title: string
  slug: string
  content?: string
  excerpt?: string
  featured_image?: string
  tags?: string[]
  published: boolean
  featured: boolean
  created_at: string
  updated_at: string
}

export interface ThemeSettings {
  id: string
  user_id: string
  primary_color: string
  accent_color: string
  font_family: string
  created_at: string
  updated_at: string
}

export interface ContactSubmission {
  id: string
  name: string
  email: string
  subject: string
  message: string
  responded: boolean
  responded_at?: string
  created_at: string
}

export interface ContactResponse {
  id: string
  contact_submission_id: string
  admin_user_id: string
  response_message: string
  created_at: string
  updated_at: string
}

export interface ContactDraft {
  id: string
  contact_submission_id: string
  admin_user_id: string
  draft_message: string
  created_at: string
  updated_at: string
}
