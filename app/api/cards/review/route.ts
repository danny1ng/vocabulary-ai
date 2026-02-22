import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { calculateNextReview, ReviewResult } from "@/lib/srs"

export async function POST(request: Request) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await request.json()
  const { wordId, result }: { wordId: string; result: ReviewResult } = body

  const card = await prisma.card.findFirst({
    where: { wordId, word: { userId: session.user.id } },
  })

  if (!card) return NextResponse.json({ error: "Card not found" }, { status: 404 })

  const { interval, ease, nextReviewAt } = calculateNextReview(card.interval, card.ease, result)

  const updated = await prisma.card.update({
    where: { id: card.id },
    data: {
      interval,
      ease,
      nextReviewAt,
      reviewCount: { increment: 1 },
      status:
        result === "know" && interval >= 7
          ? "KNOWN"
          : result === "hard"
          ? "DIFFICULT"
          : result === "again"
          ? "LEARNING"
          : "LEARNING",
    },
  })

  return NextResponse.json(updated)
}
