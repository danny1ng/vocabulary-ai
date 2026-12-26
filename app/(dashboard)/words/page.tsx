import Link from "next/link"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Button } from "@/components/ui/button"
import { WordList } from "@/components/words/WordList"
import { Plus } from "lucide-react"
import { pluralize } from "@/lib/utils"

type SearchParams = Promise<{ groupId?: string }>

export default async function WordsPage({ searchParams }: { searchParams: SearchParams }) {
  const session = await auth()
  const userId = session!.user!.id!
  const { groupId } = await searchParams

  const [groups, words] = await Promise.all([
    prisma.group.findMany({
      where: { userId },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.word.findMany({
      where: {
        userId,
        ...(groupId ? { groups: { some: { groupId } } } : {}),
      },
      include: {
        translations: true,
        groups: { include: { group: true } },
        card: true,
      },
      orderBy: { createdAt: "desc" },
    }),
  ])

  const activeGroupName = groups.find((group) => group.id === groupId)?.name

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Words</h2>
          <p className="text-muted-foreground">
            {pluralize(words.length, "word")}{activeGroupName ? ` in “${activeGroupName}”` : " in your vocabulary"}
          </p>
        </div>
        <Button asChild>
          <Link href="/words/new">
            <Plus size={16} className="mr-2" /> Add word
          </Link>
        </Button>
      </div>
      {groups.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <Button asChild variant={groupId ? "outline" : "default"} size="sm">
            <Link href="/words">All groups</Link>
          </Button>
          {groups.map((group) => (
            <Button
              key={group.id}
              asChild
              variant={groupId === group.id ? "default" : "outline"}
              size="sm"
            >
              <Link href={`/words?groupId=${group.id}`}>{group.name}</Link>
            </Button>
          ))}
        </div>
      )}
      <WordList words={words} />
    </div>
  )
}
