import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { translateText } from "@/lib/ai"

export async function POST(request: Request) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await request.json()
  const { text, sourceLanguage, targetLanguage } = body

  if (!text || !sourceLanguage || !targetLanguage) {
    return NextResponse.json(
      { error: "text, sourceLanguage and targetLanguage are required" },
      { status: 400 }
    )
  }

  const translatedText = await translateText(text, sourceLanguage, targetLanguage)
  return NextResponse.json({ translatedText })
}
