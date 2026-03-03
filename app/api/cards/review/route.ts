import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { calculateNextReview, ReviewResult } from "@/lib/srs"
import { internalServerError, notFound, unauthorized } from "@/lib/api"

type ReviewDirection = "forward" | "reverse"

function statusFromReview(result: ReviewResult, interval: number) {
  if (result === "know" && interval >= 7) return "KNOWN" as const
  if (result === "hard") return "DIFFICULT" as const
  return "LEARNING" as const
}

export async function POST(request: Request) {
  try {
    const session = await auth()
    if (!session?.user?.id) return unauthorized()

    const body = await request.json()
    const {
      wordId,
      result,
      direction = "forward",
    }: { wordId: string; result: ReviewResult; direction?: ReviewDirection } = body

    const normalizedDirection: ReviewDirection =
      direction === "reverse" ? "reverse" : "forward"

    const card = await prisma.card.findFirst({
      where: { wordId, word: { userId: session.user.id } },
    })

    if (!card) return notFound("Card not found")

    const { interval, ease, nextReviewAt } = calculateNextReview(card.interval, card.ease, result)
    const directionalStatus = statusFromReview(result, interval)
    const directionStatusUpdate =
      normalizedDirection === "reverse"
        ? { reverseStatus: directionalStatus }
        : { forwardStatus: directionalStatus }

    const updated = await prisma.card.update({
      where: { id: card.id },
      data: {
        interval,
        ease,
        nextReviewAt,
        reviewCount: { increment: 1 },
        status: directionalStatus,
        ...directionStatusUpdate,
      },
    })

    return NextResponse.json(updated)
  } catch (error) {
    return internalServerError(error, "cards/review")
  }
}
