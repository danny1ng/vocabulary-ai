import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET(request: Request) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const groupId = searchParams.get("groupId")
  const search = searchParams.get("search")

  const words = await prisma.word.findMany({
    where: {
      userId: session.user.id,
      ...(groupId && { groups: { some: { groupId } } }),
      ...(search && { word: { contains: search, mode: "insensitive" } }),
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
}

export async function POST(request: Request) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await request.json()
  const { word, language, translations, examples, groupIds } = body

  if (!word || !language) {
    return NextResponse.json({ error: "word and language are required" }, { status: 400 })
  }

  const created = await prisma.word.create({
    data: {
      word,
      language,
      userId: session.user.id,
      translations: {
        create: translations ?? [],
      },
      examples: {
        create: examples ?? [],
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
}
