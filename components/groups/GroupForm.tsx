"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Loader2 } from "lucide-react"

interface GroupFormProps {
  initialData?: { id?: string; name?: string; description?: string }
  onSuccess?: () => void
}

export function GroupForm({ initialData, onSuccess }: GroupFormProps) {
  const router = useRouter()
  const isEdit = !!initialData?.id
  const [name, setName] = useState(initialData?.name ?? "")
  const [description, setDescription] = useState(initialData?.description ?? "")
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) { toast.error("Enter a group name"); return }

    setLoading(true)
    try {
      const url = isEdit ? `/api/groups/${initialData!.id}` : "/api/groups"
      const method = isEdit ? "PUT" : "POST"
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), description: description.trim() || null }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.error || "Failed to save")
      toast.success(isEdit ? "Group updated" : "Group created")
      onSuccess?.()
      router.push("/groups")
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save")
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-sm">
      <div className="space-y-2">
        <Label>Name</Label>
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Animals" required />
      </div>
      <div className="space-y-2">
        <Label>Description (optional)</Label>
        <Textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Short description of the group"
          rows={2}
        />
      </div>
      <Button type="submit" disabled={loading}>
        {loading && <Loader2 size={14} className="animate-spin mr-2" />}
        {isEdit ? "Save" : "Create group"}
      </Button>
    </form>
  )
}
