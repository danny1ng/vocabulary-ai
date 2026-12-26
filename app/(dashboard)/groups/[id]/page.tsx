import { notFound } from "next/navigation"
import Link from "next/link"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Button } from "@/components/ui/button"
import { WordList } from "@/components/words/WordList"
import { GraduationCap, Pencil } from "lucide-react"
import { pluralize } from "@/lib/utils"

type Params = { params: Promise<{ id: string }> }

export default async function GroupDetailPage({ params }: Params) {
  const session = await auth()
  const userId = session!.user!.id!
  const { id } = await params

  const group = await prisma.group.findFirst({
    where: { id, userId },
    include: {
      words: {
        include: {
          word: {
            include: {
              translations: true,
              groups: { include: { group: true } },
              card: true,
            },
          },
        },
      },
    },
  })

  if (!group) notFound()

  const words = group.words.map((wg) => wg.word)

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-2xl font-bold">{group.name}</h2>
          {group.description && (
            <p className="text-muted-foreground">{group.description}</p>
          )}
          <p className="text-sm text-muted-foreground mt-1">{pluralize(words.length, "word")}</p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href={`/study?groupId=${group.id}`}>
              <GraduationCap size={14} className="mr-2" /> Study
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href={`/groups/${id}/edit`}>
              <Pencil size={14} className="mr-2" /> Edit
            </Link>
          </Button>
        </div>
      </div>
      <WordList words={words} />
    </div>
  )
}
