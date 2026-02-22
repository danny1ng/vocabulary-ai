import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { badRequest, conflict, internalServerError, unauthorized } from "@/lib/api"

const DEFAULT_LIMIT = 20
const MAX_LIMIT = 100

type GroupPayloadResult =
  | { name: string; description: string | null }
  | { error: string }
  | null

function normalizeGroupPayload(body: unknown): GroupPayloadResult {
  if (!body || typeof body !== "object") return null

  const name = typeof (body as { name?: unknown }).name === "string"
    ? (body as { name: string }).name.trim()
    : ""
  const rawDescription = (body as { description?: unknown }).description
  const description = typeof rawDescription === "string" ? rawDescription.trim() : ""

  if (!name) return { error: "name is required" }
  if (name.length > 80) return { error: "name must be 80 characters or less" }
  if (description.length > 500) return { error: "description must be 500 characters or less" }

  return { name, description: description || null }
}

export async function GET(request: Request) {
  try {
    const session = await auth()
    if (!session?.user?.id) return unauthorized()

    const { searchParams } = new URL(request.url)
    const search = searchParams.get("search")?.trim()
    const offset = Math.max(Number(searchParams.get("offset") ?? "0") || 0, 0)
    const requestedLimit = Number(searchParams.get("limit") ?? String(DEFAULT_LIMIT)) || DEFAULT_LIMIT
    const limit = Math.min(Math.max(requestedLimit, 1), MAX_LIMIT)
    const sort = searchParams.get("sort") ?? "createdAt_desc"
    const orderBy =
      sort === "createdAt_asc"
        ? { createdAt: "asc" as const }
        : sort === "name_asc"
          ? { name: "asc" as const }
          : sort === "name_desc"
            ? { name: "desc" as const }
            : { createdAt: "desc" as const }

    const where = {
      userId: session.user.id,
      ...(search && { name: { contains: search, mode: "insensitive" as const } }),
    }

    const [items, total] = await Promise.all([
      prisma.group.findMany({
        where,
        include: { _count: { select: { words: true } } },
        orderBy,
        skip: offset,
        take: limit,
      }),
      prisma.group.count({ where }),
    ])

    return NextResponse.json({
      items,
      total,
      limit,
      offset,
    })
  } catch (error) {
    return internalServerError(error, "groups/get")
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth()
    if (!session?.user?.id) return unauthorized()

    const parsed = normalizeGroupPayload(await request.json())
    if (!parsed) return badRequest("invalid payload")
    if ("error" in parsed) return badRequest(parsed.error)

    const existing = await prisma.group.findFirst({
      where: {
        userId: session.user.id,
        name: { equals: parsed.name, mode: "insensitive" },
      },
      select: { id: true },
    })
    if (existing) return conflict("group with this name already exists")

    const group = await prisma.group.create({
      data: { name: parsed.name, description: parsed.description, userId: session.user.id },
      include: { _count: { select: { words: true } } },
    })

    return NextResponse.json(group, { status: 201 })
  } catch (error) {
    return internalServerError(error, "groups/post")
  }
}
