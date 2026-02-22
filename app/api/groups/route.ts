import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { badRequest, internalServerError, unauthorized } from "@/lib/api"

export async function GET() {
  try {
    const session = await auth()
    if (!session?.user?.id) return unauthorized()

    const groups = await prisma.group.findMany({
      where: { userId: session.user.id },
      include: { _count: { select: { words: true } } },
      orderBy: { createdAt: "desc" },
    })

    return NextResponse.json(groups)
  } catch (error) {
    return internalServerError(error, "groups/get")
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth()
    if (!session?.user?.id) return unauthorized()

    const body = await request.json()
    const { name, description } = body

    if (!name) return badRequest("name is required")

    const group = await prisma.group.create({
      data: { name, description, userId: session.user.id },
      include: { _count: { select: { words: true } } },
    })

    return NextResponse.json(group, { status: 201 })
  } catch (error) {
    return internalServerError(error, "groups/post")
  }
}
