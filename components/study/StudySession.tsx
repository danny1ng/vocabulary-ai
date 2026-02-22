"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { CheckCircle, RefreshCw, Volume2, XCircle, Minus } from "lucide-react"

export type CardWord = {
  id: string
  word: string
  language: string
  translations: { text: string }[]
  examples: { text: string; source: string }[]
  card: { id: string; status: string }
}

export function StudySession({ cards }: { cards: CardWord[] }) {
  const router = useRouter()
  const [queue, setQueue] = useState(cards)
  const [current, setCurrent] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [done, setDone] = useState(false)
  const [stats, setStats] = useState({ know: 0, hard: 0, again: 0 })

  const card = queue[current]

  function speak() {
    const utter = new SpeechSynthesisUtterance(card.word)
    utter.lang = card.language
    speechSynthesis.speak(utter)
  }

  async function answer(result: "know" | "hard" | "again") {
    setStats((s) => ({ ...s, [result]: s[result] + 1 }))

    await fetch("/api/cards/review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ wordId: card.id, result }),
    })

    const next = current + 1
    if (next >= queue.length) {
      setDone(true)
    } else {
      setCurrent(next)
      setFlipped(false)
    }
  }

  if (done) {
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

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>{current + 1} / {queue.length}</span>
        <Badge variant="outline">{card.language.toUpperCase()}</Badge>
      </div>

      {/* Карточка */}
      <Card
        className="cursor-pointer min-h-48 flex items-center justify-center hover:shadow-md transition-shadow"
        onClick={() => setFlipped(true)}
      >
        <CardContent className="pt-6 text-center space-y-4">
          <div className="flex items-center justify-center gap-3">
            <p className="text-3xl font-bold">{card.word}</p>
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
                {card.translations.map((t) => t.text).join(", ")}
              </p>
              {card.examples[0] && (
                <p className="text-sm text-muted-foreground italic">"{card.examples[0].text}"</p>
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
