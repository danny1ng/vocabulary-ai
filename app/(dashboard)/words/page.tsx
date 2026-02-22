import Link from "next/link"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Button } from "@/components/ui/button"
import { WordList } from "@/components/words/WordList"
import { Plus } from "lucide-react"

export default async function WordsPage() {
  const session = await auth()
  const userId = session!.user!.id!

  const words = await prisma.word.findMany({
    where: { userId },
    include: {
      translations: true,
      groups: { include: { group: true } },
      card: true,
    },
    orderBy: { createdAt: "desc" },
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Слова</h2>
          <p className="text-muted-foreground">{words.length} слов в словаре</p>
        </div>
        <Button asChild>
          <Link href="/words/new">
            <Plus size={16} className="mr-2" /> Добавить слово
          </Link>
        </Button>
      </div>
      <WordList words={words} />
    </div>
  )
}
