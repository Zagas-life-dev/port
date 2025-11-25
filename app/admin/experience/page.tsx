import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ExperienceManager } from "@/components/admin/experience-manager"

export default function AdminExperiencePage() {
  return (
    <div>
      <Link href="/admin">
        <Button variant="outline" className="mb-4">&larr; Back to Admin</Button>
      </Link>
      <ExperienceManager />
    </div>
  )
}
