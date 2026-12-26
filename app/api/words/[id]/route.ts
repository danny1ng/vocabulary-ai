import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { internalServerError, notFound, unauthorized } from "@/lib/api"

type Params = { params: Promise<{ id: string }> }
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

export async function GET(_req: Request, { params }: Params) {
  try {
    const session = await auth()
    if (!session?.user?.id) return unauthorized()

    const { id } = await params
    const word = await prisma.word.findFirst({
      where: { id, userId: session.user.id },
      include: {
        translations: true,
        examples: true,
        groups: { include: { group: true } },
        card: true,
      },
    })

    if (!word) return notFound()
    return NextResponse.json(word)
  } catch (error) {
    return internalServerError(error, "words/[id]/get")
  }
}

export async function PUT(request: Request, { params }: Params) {
  try {
    const session = await auth()
    if (!session?.user?.id) return unauthorized()

    const { id } = await params
    const body = await request.json()
    const { word, language, translations, examples, groupIds } = body

    const existing = await prisma.word.findFirst({ where: { id, userId: session.user.id } })
    if (!existing) return notFound()

    const nativeLanguage = translations?.[0]?.targetLanguage ?? existing.language
    const normalizedExamples = normalizeExamples(examples, nativeLanguage)

    // Update the word: delete the old translations/groups and create new ones
    const updated = await prisma.word.update({
      where: { id },
      data: {
        ...(word && { word }),
        ...(language && { language }),
        ...(translations && {
          translations: {
            deleteMany: {},
            create: translations,
          },
        }),
        ...(examples && {
          examples: {
            deleteMany: {},
            create: normalizedExamples,
          },
        }),
        ...(groupIds && {
          groups: {
            deleteMany: {},
            create: groupIds.map((groupId: string) => ({ groupId })),
          },
        }),
      },
      include: {
        translations: true,
        examples: true,
        groups: { include: { group: true } },
        card: true,
      },
    })

    return NextResponse.json(updated)
  } catch (error) {
    return internalServerError(error, "words/[id]/put")
  }
}

export async function DELETE(_req: Request, { params }: Params) {
  try {
    const session = await auth()
    if (!session?.user?.id) return unauthorized()

    const { id } = await params
    const existing = await prisma.word.findFirst({ where: { id, userId: session.user.id } })
    if (!existing) return notFound()

    await prisma.word.delete({ where: { id } })
    return new NextResponse(null, { status: 204 })
  } catch (error) {
    return internalServerError(error, "words/[id]/delete")
  }
}
