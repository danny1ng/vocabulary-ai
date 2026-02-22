import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { StudySession } from "@/components/study/StudySession"

export default async function StudySessionPage({
  searchParams,
}: {
  searchParams: Promise<{ groupId?: string }>
}) {
  const session = await auth()
  const userId = session!.user!.id!
  const { groupId } = await searchParams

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

  if (cards.length === 0) redirect("/study")

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Карточки</h2>
        <p className="text-muted-foreground">{cards.length} слов для повторения</p>
      </div>
      <StudySession cards={cards} />
    </div>
  )
}
