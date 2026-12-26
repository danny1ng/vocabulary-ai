import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { StudySession } from "@/components/study/StudySession"
import { parseStudyMode } from "@/lib/study-mode"
import { pluralize } from "@/lib/utils"

export default async function StudySessionPage({
  searchParams,
}: {
  searchParams: Promise<{ groupId?: string; mode?: string }>
}) {
  const session = await auth()
  const userId = session!.user!.id!
  const { groupId, mode } = await searchParams
  const studyMode = parseStudyMode(mode)

  const cards = await prisma.word.findMany({
    where: {
      userId,
      ...(groupId && { groups: { some: { groupId } } }),
      card: { nextReviewAt: { lte: new Date() } },
    },
    include: {
      translations: true,
      examples: { take: 1 },
      card: true,
    },
    orderBy: { card: { nextReviewAt: "asc" } },
  })

  // card is always present; this filter only narrows the type for TypeScript
  const cardsWithCard = cards.filter((w) => w.card !== null) as (typeof cards[number] & {
    card: NonNullable<(typeof cards[number])["card"]>
  })[]

  if (cardsWithCard.length === 0) redirect("/study")

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Flashcards</h2>
        <p className="text-muted-foreground">{pluralize(cardsWithCard.length, "word")} to review</p>
      </div>
      <StudySession cards={cardsWithCard} mode={studyMode} />
    </div>
  )
}
