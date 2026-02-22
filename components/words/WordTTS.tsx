"use client"

import { Button } from "@/components/ui/button"
import { Volume2 } from "lucide-react"

export function WordTTS({ word, language }: { word: string; language: string }) {
  function speak() {
    const utter = new SpeechSynthesisUtterance(word)
    utter.lang = language
    speechSynthesis.speak(utter)
  }

  return (
    <Button variant="ghost" size="icon" onClick={speak} title="Произношение">
      <Volume2 size={18} />
    </Button>
  )
}
