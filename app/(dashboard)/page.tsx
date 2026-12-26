import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { BookOpen, FolderOpen, GraduationCap, Star } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { pluralize } from "@/lib/utils"

export default async function DashboardPage() {
  const session = await auth()
  const userId = session!.user!.id!

  const [wordCount, groupCount, dueCount] = await Promise.all([
    prisma.word.count({ where: { userId } }),
    prisma.group.count({ where: { userId } }),
    prisma.card.count({
      where: { word: { userId }, nextReviewAt: { lte: new Date() } },
    }),
  ])

  const stats = [
    { label: "Total words", value: wordCount, icon: BookOpen, href: "/words" },
    { label: "Groups", value: groupCount, icon: FolderOpen, href: "/groups" },
    { label: "Due for review", value: dueCount, icon: GraduationCap, href: "/study" },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Welcome!</h2>
        <p className="text-muted-foreground">Your personal vocabulary</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {stats.map(({ label, value, icon: Icon, href }) => (
          <Link key={href} href={href}>
            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
                <Icon size={18} className="text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{value}</div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {dueCount > 0 && (
        <Card className="border-primary/50 bg-primary/5">
          <CardContent className="pt-6 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Star className="text-primary" size={20} />
              <div>
                <p className="font-medium">Time to review!</p>
                <p className="text-sm text-muted-foreground">{pluralize(dueCount, "word")} due for review</p>
              </div>
            </div>
            <Button asChild>
              <Link href="/study">Start</Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
