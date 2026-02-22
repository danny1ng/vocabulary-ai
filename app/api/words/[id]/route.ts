import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

type Params = { params: Promise<{ id: string }> }

export async function GET(_req: Request, { params }: Params) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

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

  if (!word) return NextResponse.json({ error: "Not found" }, { status: 404 })
  return NextResponse.json(word)
}

export async function PUT(request: Request, { params }: Params) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id } = await params
  const body = await request.json()
  const { word, language, translations, examples, groupIds } = body

  const existing = await prisma.word.findFirst({ where: { id, userId: session.user.id } })
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })

  // Обновляем слово: удаляем старые переводы/группы и создаём новые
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
          create: examples,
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
}

export async function DELETE(_req: Request, { params }: Params) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id } = await params
  const existing = await prisma.word.findFirst({ where: { id, userId: session.user.id } })
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })

  await prisma.word.delete({ where: { id } })
  return new NextResponse(null, { status: 204 })
}
