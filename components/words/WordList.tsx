"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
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

  const normalizedSearch = search.toLowerCase().trim()
  const filtered = words.filter((w) => {
    if (!normalizedSearch) return true

    const matchesWord = w.word.toLowerCase().includes(normalizedSearch)
    const matchesTranslation = w.translations.some((t) =>
      t.text.toLowerCase().includes(normalizedSearch)
    )

    return matchesWord || matchesTranslation
  })

  function speak(word: string, lang: string) {
    const utter = new SpeechSynthesisUtterance(word)
    utter.lang = lang
    speechSynthesis.speak(utter)
  }

  async function deleteWord(id: string) {
    if (!confirm("Delete this word?")) return
    const res = await fetch(`/api/words/${id}`, { method: "DELETE" })
    if (res.ok) {
      setWords((prev) => prev.filter((w) => w.id !== id))
      toast.success("Word deleted")
      router.refresh()
    } else {
      toast.error("Failed to delete")
    }
  }

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="pl-9"
          placeholder="Search words or translations..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {filtered.length === 0 && (
        <p className="text-muted-foreground text-center py-12">No words found</p>
      )}

      <div className="rounded-md border">
        <table className="w-full table-fixed text-sm">
          <thead className="bg-muted/40">
            <tr className="text-left">
              <th className="px-3 py-2 font-medium w-[30%] sm:w-[23%]">Word</th>
              <th className="px-3 py-2 font-medium w-[46%] sm:w-[33%]">Translation</th>
              <th className="hidden sm:table-cell px-3 py-2 font-medium w-[10%]">Language</th>
              <th className="hidden sm:table-cell px-3 py-2 font-medium w-[14%]">Status</th>
              <th className="px-3 py-2 font-medium w-[14%] sm:w-[12%]">Groups</th>
              <th className="px-3 py-2 font-medium w-[10%] sm:w-[8%] text-right"></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((w) => (
              <tr key={w.id} className="border-t align-top">
                <td className="px-3 py-2 break-words whitespace-normal">
                  <Link href={`/words/${w.id}`} className="font-semibold hover:underline">
                    {w.word}
                  </Link>
                </td>
                <td className="px-3 py-2 text-muted-foreground break-words whitespace-normal">
                  {w.translations.map((t) => t.text).join(", ") || "—"}
                </td>
                <td className="hidden sm:table-cell px-3 py-2 uppercase text-xs text-muted-foreground break-words whitespace-normal">
                  {w.language}
                </td>
                <td className="hidden sm:table-cell px-3 py-2 break-words whitespace-normal">
                  {w.card ? (
                    <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${STATUS_COLORS[w.card.status] ?? ""}`}>
                      {w.card.status}
                    </span>
                  ) : (
                    <span className="text-muted-foreground text-xs">—</span>
                  )}
                </td>
                <td className="px-3 py-2 break-words whitespace-normal">
                  {w.groups.length > 0 ? (
                    <div className="flex gap-1 flex-wrap">
                      {w.groups.map(({ group }) => (
                        <Badge key={group.id} variant="secondary" className="text-xs break-all">
                          {group.name}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <span className="text-muted-foreground text-xs">—</span>
                  )}
                </td>
                <td className="px-2 py-2">
                  <div className="flex items-center justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="hidden sm:inline-flex"
                      onClick={() => speak(w.word, w.language)}
                      title="Pronounce"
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
                            <Pencil size={14} className="mr-2" /> Edit
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-destructive"
                          onClick={() => deleteWord(w.id)}
                        >
                          <Trash2 size={14} className="mr-2" /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
