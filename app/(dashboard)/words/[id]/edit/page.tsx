import { notFound } from "next/navigation"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { WordForm } from "@/components/words/WordForm"

type Params = { params: Promise<{ id: string }> }

export default async function EditWordPage({ params }: Params) {
  const session = await auth()
  const userId = session!.user!.id!
  const { id } = await params

  const [word, groups] = await Promise.all([
    prisma.word.findFirst({
      where: { id, userId },
      include: {
        translations: true,
        examples: true,
        groups: { include: { group: true } },
      },
    }),
    prisma.group.findMany({
      where: { userId },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ])

  if (!word) notFound()

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Редактировать слово</h2>
        <p className="text-muted-foreground">{word.word}</p>
      </div>
      <WordForm
        groups={groups}
        initialData={{
          id: word.id,
          word: word.word,
          language: word.language,
          translations: word.translations.map((t) => ({
            text: t.text,
            targetLanguage: t.targetLanguage,
          })),
          examples: word.examples.map((e) => ({
            text: e.text,
            translation: e.translation,
            translationLanguage: e.translationLanguage,
            source: e.source as "USER" | "AI",
          })),
          groupIds: word.groups.map((g) => g.groupId),
        }}
      />
    </div>
  )
}
