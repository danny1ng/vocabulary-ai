import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { internalServerError, notFound, unauthorized } from "@/lib/api"

type Params = { params: Promise<{ id: string }> }

export async function GET(_req: Request, { params }: Params) {
  try {
    const session = await auth()
    if (!session?.user?.id) return unauthorized()

    const { id } = await params
    const group = await prisma.group.findFirst({
      where: { id, userId: session.user.id },
      include: {
        words: {
          include: {
            word: { include: { translations: true, card: true } },
          },
        },
        _count: { select: { words: true } },
      },
    })

    if (!group) return notFound()
    return NextResponse.json(group)
  } catch (error) {
    return internalServerError(error, "groups/[id]/get")
  }
}

export async function PUT(request: Request, { params }: Params) {
  try {
    const session = await auth()
    if (!session?.user?.id) return unauthorized()

    const { id } = await params
    const body = await request.json()
    const { name, description } = body

    const existing = await prisma.group.findFirst({ where: { id, userId: session.user.id } })
    if (!existing) return notFound()

    const updated = await prisma.group.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(description !== undefined && { description }),
      },
      include: { _count: { select: { words: true } } },
    })

    return NextResponse.json(updated)
  } catch (error) {
    return internalServerError(error, "groups/[id]/put")
  }
}

export async function DELETE(_req: Request, { params }: Params) {
  try {
    const session = await auth()
    if (!session?.user?.id) return unauthorized()

    const { id } = await params
    const existing = await prisma.group.findFirst({ where: { id, userId: session.user.id } })
    if (!existing) return notFound()

    await prisma.group.delete({ where: { id } })
    return new NextResponse(null, { status: 204 })
  } catch (error) {
    return internalServerError(error, "groups/[id]/delete")
  }
}
