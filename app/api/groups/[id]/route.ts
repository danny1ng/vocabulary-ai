import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { badRequest, conflict, internalServerError, notFound, unauthorized } from "@/lib/api"

type Params = { params: Promise<{ id: string }> }

function normalizeGroupUpdate(body: unknown) {
  if (!body || typeof body !== "object") return null

  const payload: { name?: string; description?: string | null } = {}
  if ("name" in body) {
    if (typeof (body as { name?: unknown }).name !== "string") return { error: "name must be a string" }
    const name = (body as { name: string }).name.trim()
    if (!name) return { error: "name is required" }
    if (name.length > 80) return { error: "name must be 80 characters or less" }
    payload.name = name
  }

  if ("description" in body) {
    const rawDescription = (body as { description?: unknown }).description
    if (rawDescription === null) {
      payload.description = null
    } else if (typeof rawDescription === "string") {
      const description = rawDescription.trim()
      if (description.length > 500) return { error: "description must be 500 characters or less" }
      payload.description = description || null
    } else {
      return { error: "description must be a string or null" }
    }
  }

  return payload
}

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
    const parsed = normalizeGroupUpdate(await request.json())
    if (!parsed) return badRequest("invalid payload")
    if ("error" in parsed) return badRequest(parsed.error)

    const existing = await prisma.group.findFirst({ where: { id, userId: session.user.id } })
    if (!existing) return notFound()

    if (parsed.name) {
      const duplicate = await prisma.group.findFirst({
        where: {
          userId: session.user.id,
          id: { not: id },
          name: { equals: parsed.name, mode: "insensitive" },
        },
        select: { id: true },
      })
      if (duplicate) return conflict("group with this name already exists")
    }

    const updated = await prisma.group.update({
      where: { id },
      data: parsed,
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
