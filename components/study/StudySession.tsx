"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { CheckCircle, RefreshCw, Volume2, XCircle, Minus } from "lucide-react"
import type { StudyMode } from "@/lib/study-mode"

export type CardWord = {
  id: string
  word: string
  language: string
  translations: { text: string }[]
  examples: { text: string; source: string }[]
  card: { id: string; status: string }
}

type QueueDirection = "forward" | "reverse"

type QueueItem = {
  card: CardWord
  direction: QueueDirection
}

const MODE_BADGES: Record<StudyMode, string> = {
  forward: "Изучаемый -> Родной",
  reverse: "Родной -> Изучаемый",
  mixed: "Смешанный",
}

function buildInitialQueue(cards: CardWord[], mode: StudyMode): QueueItem[] {
  if (mode === "forward") {
    return cards.map((card) => ({ card, direction: "forward" }))
  }

  if (mode === "reverse") {
    return cards
      .filter((card) => card.translations.length > 0)
      .map((card) => ({ card, direction: "reverse" }))
  }

  return cards.map((card) => {
    const canUseReverse = card.translations.length > 0
    const direction: QueueDirection =
      canUseReverse && Math.random() >= 0.5 ? "reverse" : "forward"
    return { card, direction }
  })
}

export function StudySession({
  cards,
  mode = "forward",
}: {
  cards: CardWord[]
  mode?: StudyMode
}) {
  const router = useRouter()
  const [queue, setQueue] = useState<QueueItem[]>(() => buildInitialQueue(cards, mode))
  const [initialTotal] = useState(() => buildInitialQueue(cards, mode).length)
  const [completed, setCompleted] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [stats, setStats] = useState({ know: 0, hard: 0, again: 0 })

  const currentItem = queue[0]
  const card = currentItem?.card

  function speak() {
    if (!card) return
    const utter = new SpeechSynthesisUtterance(card.word)
    utter.lang = card.language
    speechSynthesis.speak(utter)
  }

  async function answer(result: "know" | "hard" | "again") {
    if (!currentItem) return

    setStats((s) => ({ ...s, [result]: s[result] + 1 }))

    await fetch("/api/cards/review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        wordId: currentItem.card.id,
        result,
        direction: currentItem.direction,
      }),
    })

    setQueue((prev) => {
      const [head, ...rest] = prev
      if (!head) return prev
      return result === "again" ? [...rest, head] : rest
    })
    setCompleted((value) => value + 1)
    setFlipped(false)
  }

  if (!currentItem) {
    return (
      <div className="flex flex-col items-center gap-6 py-12">
        <h3 className="text-2xl font-bold">Сессия завершена!</h3>
        <div className="flex gap-4 text-sm">
          <span className="text-green-600 font-medium">Знаю: {stats.know}</span>
          <span className="text-yellow-600 font-medium">Сложно: {stats.hard}</span>
          <span className="text-red-600 font-medium">Снова: {stats.again}</span>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" onClick={() => router.push("/study")}>К группам</Button>
          <Button onClick={() => { router.refresh(); router.push("/study/session") }}>
            <RefreshCw size={14} className="mr-2" /> Ещё раз
          </Button>
        </div>
      </div>
    )
  }

  const modeBadge = MODE_BADGES[mode]
  const isReverse = currentItem.direction === "reverse"
  const frontText = isReverse ? card.translations.map((t) => t.text).join(", ") : card.word
  const backText = isReverse ? card.word : card.translations.map((t) => t.text).join(", ")
  const progressTotal = initialTotal > 0 ? initialTotal : queue.length
  const progressCurrent = Math.min(completed + 1, progressTotal)

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>{progressCurrent} / {progressTotal}</span>
        <div className="flex gap-2">
          <Badge variant="outline">{modeBadge}</Badge>
          <Badge variant="outline">{card.language.toUpperCase()}</Badge>
        </div>
      </div>

      {/* Карточка */}
      <Card
        className="cursor-pointer min-h-48 flex items-center justify-center hover:shadow-md transition-shadow"
        onClick={() => setFlipped(true)}
      >
        <CardContent className="pt-6 text-center space-y-4">
          <div className="flex items-center justify-center gap-3">
            <p className="text-3xl font-bold">{frontText || "—"}</p>
            <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); speak() }}>
              <Volume2 size={18} />
            </Button>
          </div>

          {!flipped && (
            <p className="text-muted-foreground text-sm">Нажмите, чтобы увидеть перевод</p>
          )}

          {flipped && (
            <div className="space-y-3 border-t pt-4">
              <p className="text-xl text-primary font-medium">
                {backText || "—"}
              </p>
              {card.examples[0] && (
                <p className="text-sm text-muted-foreground italic">
                  &ldquo;{card.examples[0].text}&rdquo;
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Кнопки ответа */}
      {flipped && (
        <div className="grid grid-cols-3 gap-3">
          <Button
            variant="outline"
            className="border-red-200 text-red-600 hover:bg-red-50"
            onClick={() => answer("again")}
          >
            <XCircle size={16} className="mr-2" /> Снова
          </Button>
          <Button
            variant="outline"
            className="border-yellow-200 text-yellow-600 hover:bg-yellow-50"
            onClick={() => answer("hard")}
          >
            <Minus size={16} className="mr-2" /> Сложно
          </Button>
          <Button
            variant="outline"
            className="border-green-200 text-green-600 hover:bg-green-50"
            onClick={() => answer("know")}
          >
            <CheckCircle size={16} className="mr-2" /> Знаю
          </Button>
        </div>
      )}

      {!flipped && (
        <Button className="w-full" onClick={() => setFlipped(true)}>
          Показать ответ
        </Button>
      )}
    </div>
  )
}
