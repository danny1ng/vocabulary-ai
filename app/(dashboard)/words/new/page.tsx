import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { WordForm } from "@/components/words/WordForm"

export default async function NewWordPage() {
  const session = await auth()
  const userId = session!.user!.id!

  const groups = await prisma.group.findMany({
    where: { userId },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  })

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Новое слово</h2>
        <p className="text-muted-foreground">Добавьте слово в свой словарь</p>
      </div>
      <WordForm groups={groups} />
    </div>
  )
}
