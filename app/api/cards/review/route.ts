import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { calculateNextReview, ReviewResult } from "@/lib/srs"
import { internalServerError, notFound, unauthorized } from "@/lib/api"

export async function POST(request: Request) {
  try {
    const session = await auth()
    if (!session?.user?.id) return unauthorized()

    const body = await request.json()
    const { wordId, result }: { wordId: string; result: ReviewResult } = body

    const card = await prisma.card.findFirst({
      where: { wordId, word: { userId: session.user.id } },
    })

    if (!card) return notFound("Card not found")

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
  } catch (error) {
    return internalServerError(error, "cards/review")
  }
}
