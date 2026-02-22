import Link from "next/link"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { GraduationCap } from "lucide-react"

export default async function StudyPage({
  searchParams,
}: {
  searchParams: Promise<{ groupId?: string }>
}) {
  const session = await auth()
  const userId = session!.user!.id!
  const { groupId } = await searchParams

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

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Учить</h2>
        <p className="text-muted-foreground">Выберите группу для повторения</p>
      </div>

      <Card className={totalDue > 0 ? "border-primary/50 bg-primary/5" : ""}>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center justify-between">
            <span>Все слова</span>
            {totalDue > 0 && <Badge>{totalDue} к повторению</Badge>}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Button asChild disabled={totalDue === 0}>
            <Link href="/study/session">
              <GraduationCap size={16} className="mr-2" />
              {totalDue > 0 ? `Начать (${totalDue} слов)` : "Нет слов для повторения"}
            </Link>
          </Button>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {groups.map((g) => {
          const dueInGroup = g.words.filter((wg) => wg.word.card).length
          return (
            <Card key={g.id} className={dueInGroup > 0 ? "border-primary/30" : ""}>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center justify-between">
                  <span>{g.name}</span>
                  {dueInGroup > 0 && <Badge variant="secondary">{dueInGroup}</Badge>}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-3">{g._count.words} слов</p>
                <Button asChild size="sm" variant="outline" disabled={dueInGroup === 0}>
                  <Link href={`/study/session?groupId=${g.id}`}>
                    <GraduationCap size={14} className="mr-2" />
                    {dueInGroup > 0 ? "Учить" : "Всё повторено"}
                  </Link>
                </Button>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
