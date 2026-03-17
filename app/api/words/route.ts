import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { badRequest, internalServerError, unauthorized } from "@/lib/api"

type ExampleInput = {
  text?: string
  translation?: string
  translationLanguage?: string
  source?: "USER" | "AI"
}

function normalizeExamples(examples: ExampleInput[] | undefined, nativeLanguage: string) {
  return (examples ?? [])
    .map((e) => {
      const text = e.text?.trim() ?? ""
      if (!text) return null
      const translation = e.translation?.trim() || text
      const translationLanguage = e.translationLanguage ?? nativeLanguage
      const source = e.source === "USER" ? "USER" : "AI"
      return { text, translation, translationLanguage, source }
    })
    .filter((e): e is { text: string; translation: string; translationLanguage: string; source: "USER" | "AI" } => Boolean(e))
}

export async function GET(request: Request) {
  try {
    const session = await auth()
    if (!session?.user?.id) return unauthorized()

    const { searchParams } = new URL(request.url)
    const groupId = searchParams.get("groupId")
    const search = searchParams.get("search")

    const words = await prisma.word.findMany({
      where: {
        userId: session.user.id,
        ...(groupId && { groups: { some: { groupId } } }),
        ...(search && {
          OR: [
            { word: { contains: search, mode: "insensitive" } },
            { translations: { some: { text: { contains: search, mode: "insensitive" } } } },
          ],
        }),
      },
      include: {
        translations: true,
        examples: true,
        groups: { include: { group: true } },
        card: true,
      },
      orderBy: { createdAt: "desc" },
    })

    return NextResponse.json(words)
  } catch (error) {
    return internalServerError(error, "words/get")
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth()
    if (!session?.user?.id) return unauthorized()

    const body = await request.json()
    const { word, language, translations, examples, groupIds } = body

    if (!word || !language) {
      return badRequest("word and language are required")
    }

    const nativeLanguage = translations?.[0]?.targetLanguage
    const normalizedExamples = normalizeExamples(examples, nativeLanguage ?? language)

    const created = await prisma.word.create({
      data: {
        word,
        language,
        userId: session.user.id,
        translations: {
          create: translations ?? [],
        },
        examples: {
          create: normalizedExamples,
        },
        groups: {
          create: (groupIds ?? []).map((groupId: string) => ({ groupId })),
        },
        card: { create: {} },
      },
      include: {
        translations: true,
        examples: true,
        groups: { include: { group: true } },
        card: true,
      },
    })

    return NextResponse.json(created, { status: 201 })
  } catch (error) {
    return internalServerError(error, "words/post")
  }
}
