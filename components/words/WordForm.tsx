"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Loader2, Plus, Sparkles, Trash2, X } from "lucide-react"

const LANGUAGES = [
  { code: "en", label: "Английский" },
  { code: "ru", label: "Русский" },
  { code: "de", label: "Немецкий" },
  { code: "fr", label: "Французский" },
  { code: "es", label: "Испанский" },
  { code: "it", label: "Итальянский" },
  { code: "zh", label: "Китайский" },
  { code: "ja", label: "Японский" },
  { code: "uk", label: "Украинский" },
  { code: "pl", label: "Польский" },
  { code: "pt", label: "Португальский" },
  { code: "tr", label: "Турецкий" },
  { code: "ko", label: "Корейский" },
  { code: "ar", label: "Арабский" },
]

type Group = { id: string; name: string }
type Translation = { text: string; targetLanguage: string }
type Example = { text: string; source: "USER" | "AI" }

interface WordFormProps {
  groups: Group[]
  initialData?: {
    id?: string
    word?: string
    language?: string
    translations?: Translation[]
    examples?: Example[]
    groupIds?: string[]
  }
}

export function WordForm({ groups, initialData }: WordFormProps) {
  const router = useRouter()
  const isEdit = !!initialData?.id

  const [word, setWord] = useState(initialData?.word ?? "")
  const [language, setLanguage] = useState(initialData?.language ?? "en")
  const defaultTargetLang = (initialData?.language ?? "en") === "ru" ? "en" : "ru"
  const [translations, setTranslations] = useState<Translation[]>(
    initialData?.translations ?? [{ text: "", targetLanguage: defaultTargetLang }]
  )
  const [examples, setExamples] = useState<Example[]>(initialData?.examples ?? [])
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>(initialData?.groupIds ?? [])
  const [loading, setLoading] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)

  function addTranslation() {
    // Default translation language: Russian if word is not Russian, otherwise English
    const defaultTarget = language === "ru" ? "en" : "ru"
    setTranslations([...translations, { text: "", targetLanguage: defaultTarget }])
  }

  function removeTranslation(i: number) {
    setTranslations(translations.filter((_, idx) => idx !== i))
  }

  function updateTranslation(i: number, field: keyof Translation, value: string) {
    setTranslations(translations.map((t, idx) => (idx === i ? { ...t, [field]: value } : t)))
  }

  function toggleGroup(id: string) {
    setSelectedGroupIds((prev) =>
      prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]
    )
  }

  async function generateAIExamples() {
    if (!word) { toast.error("Сначала введите слово"); return }
    setAiLoading(true)
    try {
      const res = await fetch("/api/ai/examples", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ word, language }),
      })
      const data = await res.json()
      const aiExamples: Example[] = data.results.map((text: string) => ({ text, source: "AI" as const }))
      setExamples((prev) => [...prev, ...aiExamples])
    } catch {
      toast.error("Ошибка генерации примеров")
    } finally {
      setAiLoading(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!word || !language) { toast.error("Заполните слово и язык"); return }

    setLoading(true)
    try {
      const payload = {
        word,
        language,
        translations: translations.filter((t) => t.text),
        examples: examples
          .map((e) => ({ text: e.text.trim(), source: e.source }))
          .filter((e) => e.text.length > 0),
        groupIds: selectedGroupIds,
      }

      const url = isEdit ? `/api/words/${initialData!.id}` : "/api/words"
      const method = isEdit ? "PUT" : "POST"

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      if (!res.ok) throw new Error()
      toast.success(isEdit ? "Слово обновлено" : "Слово добавлено")
      router.push("/words")
      router.refresh()
    } catch {
      toast.error("Ошибка сохранения")
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-xl">
      <div className="space-y-2">
        <Label>Слово</Label>
        <Input
          value={word}
          onChange={(e) => setWord(e.target.value)}
          placeholder="Например: serendipity"
          required
        />
      </div>

      <div className="space-y-2">
        <Label>Язык слова</Label>
        <Select value={language} onValueChange={setLanguage}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {LANGUAGES.map((l) => (
              <SelectItem key={l.code} value={l.code}>{l.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label>Переводы</Label>
          <Button type="button" variant="ghost" size="sm" onClick={addTranslation}>
            <Plus size={14} className="mr-1" /> Добавить
          </Button>
        </div>
        {translations.map((t, i) => (
          <div key={i} className="flex gap-2">
            <Select
              value={t.targetLanguage}
              onValueChange={(v) => updateTranslation(i, "targetLanguage", v)}
            >
              <SelectTrigger className="w-40 shrink-0">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LANGUAGES.map((l) => (
                  <SelectItem key={l.code} value={l.code}>{l.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              value={t.text}
              onChange={(e) => updateTranslation(i, "text", e.target.value)}
              placeholder="Перевод"
              className="flex-1"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => removeTranslation(i)}
            >
              <Trash2 size={14} />
            </Button>
          </div>
        ))}
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label>Примеры предложений</Label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={generateAIExamples}
            disabled={aiLoading}
          >
            {aiLoading ? <Loader2 size={14} className="animate-spin mr-1" /> : <Sparkles size={14} className="mr-1" />}
            Генерировать ИИ
          </Button>
        </div>
        {examples.map((ex, i) => (
          <div key={i} className="flex gap-2 items-start">
            <Textarea
              value={ex.text}
              onChange={(e) =>
                setExamples(examples.map((x, idx) => idx === i ? { ...x, text: e.target.value } : x))
              }
              rows={2}
              className="flex-1 text-sm"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="mt-1"
              onClick={() => setExamples(examples.filter((_, idx) => idx !== i))}
            >
              <X size={14} />
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setExamples([...examples, { text: "", source: "USER" }])}
        >
          <Plus size={14} className="mr-1" /> Своё предложение
        </Button>
      </div>

      {groups.length > 0 && (
        <div className="space-y-2">
          <Label>Группы</Label>
          <div className="flex flex-wrap gap-2">
            {groups.map((g) => (
              <Badge
                key={g.id}
                variant={selectedGroupIds.includes(g.id) ? "default" : "outline"}
                className="cursor-pointer"
                onClick={() => toggleGroup(g.id)}
              >
                {g.name}
              </Badge>
            ))}
          </div>
        </div>
      )}

      <Button type="submit" disabled={loading}>
        {loading && <Loader2 size={14} className="animate-spin mr-2" />}
        {isEdit ? "Сохранить изменения" : "Добавить слово"}
      </Button>
    </form>
  )
}
