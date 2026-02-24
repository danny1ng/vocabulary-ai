import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { StudyStartPanel } from "@/components/study/StudyStartPanel"

export default async function StudyPage() {
  const session = await auth()
  const userId = session!.user!.id!

  const groups = await prisma.group.findMany({
    where: { userId },
    include: {
      _count: { select: { words: true } },
      words: {
        include: {
          word: {
            include: {
              card: { where: { nextReviewAt: { lte: new Date() } } },
            },
          },
        },
      },
    },
    orderBy: { name: "asc" },
  })

  const totalDue = await prisma.card.count({
    where: { word: { userId }, nextReviewAt: { lte: new Date() } },
  })

  const groupsWithCounts = groups.map((group) => ({
    id: group.id,
    name: group.name,
    totalWords: group._count.words,
    dueCount: group.words.filter((wg) => wg.word.card).length,
  }))

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Учить</h2>
        <p className="text-muted-foreground">Выберите группу для повторения</p>
      </div>

      <StudyStartPanel totalDue={totalDue} groups={groupsWithCounts} />
    </div>
  )
}
