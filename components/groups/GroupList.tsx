"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { FolderOpen, MoreVertical, Pencil, Trash2 } from "lucide-react"

type Group = {
  id: string
  name: string
  description: string | null
  _count: { words: number }
}

export function GroupList({ groups: initial }: { groups: Group[] }) {
  const [groups, setGroups] = useState(initial)
  const router = useRouter()

  async function deleteGroup(id: string) {
    if (!confirm("Удалить группу? Слова останутся в словаре.")) return
    const res = await fetch(`/api/groups/${id}`, { method: "DELETE" })
    if (res.ok) {
      setGroups((prev) => prev.filter((g) => g.id !== id))
      toast.success("Группа удалена")
      router.refresh()
    } else {
      toast.error("Ошибка удаления")
    }
  }

  if (groups.length === 0) {
    return (
      <p className="text-muted-foreground text-center py-12">
        Групп пока нет. Создайте первую!
      </p>
    )
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {groups.map((g) => (
        <Card key={g.id} className="hover:shadow-md transition-shadow">
          <CardHeader className="pb-2 flex flex-row items-start justify-between">
            <Link href={`/groups/${g.id}`} className="flex-1">
              <CardTitle className="text-base hover:underline flex items-center gap-2">
                <FolderOpen size={16} className="text-muted-foreground" />
                {g.name}
              </CardTitle>
            </Link>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-6 w-6">
                  <MoreVertical size={14} />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem asChild>
                  <Link href={`/groups/${g.id}/edit`}>
                    <Pencil size={14} className="mr-2" /> Редактировать
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem className="text-destructive" onClick={() => deleteGroup(g.id)}>
                  <Trash2 size={14} className="mr-2" /> Удалить
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </CardHeader>
          <CardContent>
            {g.description && (
              <p className="text-sm text-muted-foreground mb-2">{g.description}</p>
            )}
            <p className="text-sm font-medium">{g._count.words} слов</p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
