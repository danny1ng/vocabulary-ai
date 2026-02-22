import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { generateExamples, generateCollocations } from "@/lib/ai"

export async function POST(request: Request) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await request.json()
  const { word, language, type = "examples" } = body

  if (!word || !language) {
    return NextResponse.json({ error: "word and language are required" }, { status: 400 })
  }

  const results =
    type === "collocations"
      ? await generateCollocations(word, language)
      : await generateExamples(word, language)

  return NextResponse.json({ results })
}
