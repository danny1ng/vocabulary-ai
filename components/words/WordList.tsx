"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { MoreVertical, Pencil, Search, Trash2, Volume2 } from "lucide-react"

type Word = {
  id: string
  word: string
  language: string
  translations: { text: string; targetLanguage: string }[]
  groups: { group: { id: string; name: string } }[]
  card: { status: string } | null
}

const STATUS_COLORS: Record<string, string> = {
  NEW: "bg-blue-100 text-blue-700",
  LEARNING: "bg-yellow-100 text-yellow-700",
  KNOWN: "bg-green-100 text-green-700",
  DIFFICULT: "bg-red-100 text-red-700",
}

export function WordList({ words: initial }: { words: Word[] }) {
  const [search, setSearch] = useState("")
  const [words, setWords] = useState(initial)
  const router = useRouter()

  useEffect(() => {
    setWords(initial)
  }, [initial])

  const filtered = words.filter((w) =>
    w.word.toLowerCase().includes(search.toLowerCase())
  )

  function speak(word: string, lang: string) {
    const utter = new SpeechSynthesisUtterance(word)
    utter.lang = lang
    speechSynthesis.speak(utter)
  }

  async function deleteWord(id: string) {
    if (!confirm("Удалить слово?")) return
    const res = await fetch(`/api/words/${id}`, { method: "DELETE" })
    if (res.ok) {
      setWords((prev) => prev.filter((w) => w.id !== id))
      toast.success("Слово удалено")
      router.refresh()
    } else {
      toast.error("Ошибка удаления")
    }
  }

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="pl-9"
          placeholder="Поиск слова..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {filtered.length === 0 && (
        <p className="text-muted-foreground text-center py-12">Слова не найдены</p>
      )}

      <div className="grid gap-3">
        {filtered.map((w) => (
          <Card key={w.id} className="hover:shadow-sm transition-shadow">
            <CardContent className="pt-4 flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <Link href={`/words/${w.id}`} className="font-semibold hover:underline text-lg">
                    {w.word}
                  </Link>
                  <span className="text-xs text-muted-foreground uppercase">{w.language}</span>
                  {w.card && (
                    <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${STATUS_COLORS[w.card.status] ?? ""}`}>
                      {w.card.status}
                    </span>
                  )}
                </div>
                <p className="text-muted-foreground text-sm mt-1">
                  {w.translations.map((t) => t.text).join(", ")}
                </p>
                {w.groups.length > 0 && (
                  <div className="flex gap-1 mt-2 flex-wrap">
                    {w.groups.map(({ group }) => (
                      <Badge key={group.id} variant="secondary" className="text-xs">
                        {group.name}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => speak(w.word, w.language)}
                  title="Произношение"
                >
                  <Volume2 size={16} />
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon">
                      <MoreVertical size={16} />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem asChild>
                      <Link href={`/words/${w.id}/edit`}>
                        <Pencil size={14} className="mr-2" /> Редактировать
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className="text-destructive"
                      onClick={() => deleteWord(w.id)}
                    >
                      <Trash2 size={14} className="mr-2" /> Удалить
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
