import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const groups = await prisma.group.findMany({
    where: { userId: session.user.id },
    include: { _count: { select: { words: true } } },
    orderBy: { createdAt: "desc" },
  })

  return NextResponse.json(groups)
}

export async function POST(request: Request) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await request.json()
  const { name, description } = body

  if (!name) return NextResponse.json({ error: "name is required" }, { status: 400 })

  const group = await prisma.group.create({
    data: { name, description, userId: session.user.id },
    include: { _count: { select: { words: true } } },
  })

  return NextResponse.json(group, { status: 201 })
}
