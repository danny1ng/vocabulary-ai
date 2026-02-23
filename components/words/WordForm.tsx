"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Languages, Loader2, Plus, Sparkles, X } from "lucide-react"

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
const LANGUAGE_CODE_SET = new Set(LANGUAGES.map((l) => l.code))

const STUDY_LANGUAGE_KEY = "vocab.preferredStudyLanguage"
const NATIVE_LANGUAGE_KEY = "vocab.preferredNativeLanguage"

type Group = { id: string; name: string }
type Translation = { text: string; targetLanguage: string }
type Example = {
  text: string
  translation: string
  translationLanguage: string
  source: "USER" | "AI"
}
type TranslateApiResponse = {
  translatedText?: string
  alternatives?: unknown
}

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
  const [nativeLanguage, setNativeLanguage] = useState(
    initialData?.translations?.[0]?.targetLanguage ?? defaultTargetLang
  )
  const [translation, setTranslation] = useState(initialData?.translations?.[0]?.text ?? "")
  const [wordAlternatives, setWordAlternatives] = useState<string[]>([])
  const [translationAlternatives, setTranslationAlternatives] = useState<string[]>([])
  const [examples, setExamples] = useState<Example[]>(
    initialData?.examples ?? []
  )
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>(initialData?.groupIds ?? [])
  const [loading, setLoading] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const [translatingWord, setTranslatingWord] = useState(false)
  const [translatingBack, setTranslatingBack] = useState(false)
  const [storageReady, setStorageReady] = useState(isEdit)

  useEffect(() => {
    if (isEdit || typeof window === "undefined") return

    const storedStudyLanguage = window.localStorage.getItem(STUDY_LANGUAGE_KEY)
    const storedNativeLanguage = window.localStorage.getItem(NATIVE_LANGUAGE_KEY)

    if (storedStudyLanguage && LANGUAGE_CODE_SET.has(storedStudyLanguage)) {
      setLanguage(storedStudyLanguage)
    }
    if (storedNativeLanguage && LANGUAGE_CODE_SET.has(storedNativeLanguage)) {
      setNativeLanguage(storedNativeLanguage)
    }
    setStorageReady(true)
  }, [isEdit])

  useEffect(() => {
    if (isEdit || !storageReady || typeof window === "undefined") return
    if (!LANGUAGE_CODE_SET.has(language)) return
    window.localStorage.setItem(STUDY_LANGUAGE_KEY, language)
  }, [isEdit, language, storageReady])

  useEffect(() => {
    if (isEdit || !storageReady || typeof window === "undefined") return
    if (!LANGUAGE_CODE_SET.has(nativeLanguage)) return
    window.localStorage.setItem(NATIVE_LANGUAGE_KEY, nativeLanguage)
  }, [isEdit, nativeLanguage, storageReady])

  useEffect(() => {
    setWordAlternatives([])
    setTranslationAlternatives([])
  }, [language, nativeLanguage])

  function toggleGroup(id: string) {
    setSelectedGroupIds((prev) =>
      prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]
    )
  }

  const languageLabel = LANGUAGES.find((l) => l.code === language)?.label ?? language
  const nativeLanguageLabel = LANGUAGES.find((l) => l.code === nativeLanguage)?.label ?? nativeLanguage

  async function translateWordToNative() {
    if (!word.trim()) {
      toast.error("Сначала введите слово")
      return
    }

    setTranslatingWord(true)
    try {
      const res = await fetch("/api/ai/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: word,
          sourceLanguage: language,
          targetLanguage: nativeLanguage,
        }),
      })

      if (!res.ok) throw new Error()
      const data: TranslateApiResponse = await res.json()
      setTranslation(data.translatedText ?? "")
      setTranslationAlternatives(
        Array.isArray(data.alternatives)
          ? data.alternatives
              .filter((item: unknown): item is string => typeof item === "string")
              .map((item: string) => item.trim())
              .filter(Boolean)
          : []
      )
    } catch {
      setTranslationAlternatives([])
      toast.error("Ошибка перевода")
    } finally {
      setTranslatingWord(false)
    }
  }

  async function translateNativeToWord() {
    if (!translation.trim()) {
      toast.error("Сначала введите перевод")
      return
    }

    setTranslatingBack(true)
    try {
      const res = await fetch("/api/ai/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: translation,
          sourceLanguage: nativeLanguage,
          targetLanguage: language,
        }),
      })

      if (!res.ok) throw new Error()
      const data: TranslateApiResponse = await res.json()
      setWord(data.translatedText ?? "")
      setWordAlternatives(
        Array.isArray(data.alternatives)
          ? data.alternatives
              .filter((item: unknown): item is string => typeof item === "string")
              .map((item: string) => item.trim())
              .filter(Boolean)
          : []
      )
    } catch {
      setWordAlternatives([])
      toast.error("Ошибка перевода")
    } finally {
      setTranslatingBack(false)
    }
  }

  async function generateAIExamples() {
    if (!word) { toast.error("Сначала введите слово"); return }
    setAiLoading(true)
    try {
      const res = await fetch("/api/ai/examples", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ word, language, nativeLanguage }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data?.error ?? "ai examples failed")
      const aiExamples: Example[] = (data.results ?? []).map(
        (item: { text: string; translation: string; translationLanguage?: string }) => ({
          text: item.text,
          translation: item.translation,
          translationLanguage: item.translationLanguage ?? nativeLanguage,
          source: "AI" as const,
        })
      )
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
        translations: translation.trim()
          ? [{ text: translation.trim(), targetLanguage: nativeLanguage }]
          : [],
        examples: examples
          .map((e) => ({
            text: e.text.trim(),
            translation: e.translation.trim() || e.text.trim(),
            translationLanguage: e.translationLanguage || nativeLanguage,
            source: e.source,
          }))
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
    <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Изучаемый язык</Label>
          <Select
            value={language}
            onValueChange={(value) => {
              if (!LANGUAGE_CODE_SET.has(value)) return
              setLanguage(value)
            }}
          >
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

        <div className="space-y-2">
          <Label>Родной язык</Label>
          <Select
            value={nativeLanguage}
            onValueChange={(value) => {
              if (!LANGUAGE_CODE_SET.has(value)) return
              setNativeLanguage(value)
            }}
          >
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
      </div>

      <div className="space-y-2">
        <Label>Слово на {languageLabel.toLowerCase()}</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={word}
            onChange={(e) => setWord(e.target.value)}
            placeholder="Введите слово"
            required
          />
          <Button
            type="button"
            variant="secondary"
            className="sm:w-44"
            onClick={translateWordToNative}
            disabled={translatingWord}
          >
            {translatingWord ? (
              <Loader2 size={14} className="animate-spin mr-2" />
            ) : (
              <Languages size={14} className="mr-2" />
            )}
            Перевести
          </Button>
        </div>
        {wordAlternatives.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {wordAlternatives.map((option, index) => (
              <Badge
                key={`${option}-${index}`}
                variant="outline"
                className="cursor-pointer"
                onClick={() => setWord(option)}
              >
                {option}
              </Badge>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-2">
        <Label>Перевод на {nativeLanguageLabel.toLowerCase()}</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={translation}
            onChange={(e) => setTranslation(e.target.value)}
            placeholder="Введите перевод"
          />
          <Button
            type="button"
            variant="secondary"
            className="sm:w-44"
            onClick={translateNativeToWord}
            disabled={translatingBack}
          >
            {translatingBack ? (
              <Loader2 size={14} className="animate-spin mr-2" />
            ) : (
              <Languages size={14} className="mr-2" />
            )}
            Перевести
          </Button>
        </div>
        {translationAlternatives.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {translationAlternatives.map((option, index) => (
              <Badge
                key={`${option}-${index}`}
                variant="outline"
                className="cursor-pointer"
                onClick={() => setTranslation(option)}
              >
                {option}
              </Badge>
            ))}
          </div>
        )}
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
            <div className="flex-1 space-y-2">
              <Textarea
                value={ex.text}
                onChange={(e) =>
                  setExamples(examples.map((x, idx) => idx === i ? { ...x, text: e.target.value } : x))
                }
                rows={2}
                className="text-sm"
                placeholder={`Пример на ${languageLabel.toLowerCase()}`}
              />
              <Textarea
                value={ex.translation}
                onChange={(e) =>
                  setExamples(examples.map((x, idx) => idx === i ? { ...x, translation: e.target.value } : x))
                }
                rows={2}
                className="text-sm"
                placeholder={`Перевод на ${nativeLanguageLabel.toLowerCase()}`}
              />
            </div>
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
          onClick={() =>
            setExamples([
              ...examples,
              {
                text: "",
                translation: "",
                translationLanguage: nativeLanguage,
                source: "USER",
              },
            ])
          }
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
