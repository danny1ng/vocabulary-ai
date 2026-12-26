import { notFound } from "next/navigation"
import Link from "next/link"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Pencil } from "lucide-react"
import { WordTTS } from "@/components/words/WordTTS"
import { pluralize } from "@/lib/utils"

type Params = { params: Promise<{ id: string }> }

export default async function WordDetailPage({ params }: Params) {
  const session = await auth()
  const userId = session!.user!.id!
  const { id } = await params

  const word = await prisma.word.findFirst({
    where: { id, userId },
    include: {
      translations: true,
      examples: true,
      groups: { include: { group: true } },
      card: true,
    },
  })

  if (!word) notFound()

  const STATUS_LABELS: Record<string, string> = {
    NEW: "New",
    LEARNING: "Learning",
    KNOWN: "Known",
    DIFFICULT: "Difficult",
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-3xl font-bold">{word.word}</h2>
            <span className="text-sm text-muted-foreground uppercase">{word.language}</span>
            <WordTTS word={word.word} language={word.language} />
          </div>
          {word.card && (
            <Badge variant="outline" className="mt-2">
              {STATUS_LABELS[word.card.status] ?? word.card.status}
            </Badge>
          )}
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href={`/words/${id}/edit`}>
            <Pencil size={14} className="mr-2" /> Edit
          </Link>
        </Button>
      </div>

      {word.translations.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base">Translations</CardTitle></CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {word.translations.map((t) => (
              <Badge key={t.id} variant="secondary">{t.text}</Badge>
            ))}
          </CardContent>
        </Card>
      )}

      {word.groups.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base">Groups</CardTitle></CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {word.groups.map(({ group }) => (
              <Link key={group.id} href={`/groups/${group.id}`}>
                <Badge>{group.name}</Badge>
              </Link>
            ))}
          </CardContent>
        </Card>
      )}

      {word.examples.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base">Examples</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {word.examples.map((ex) => (
              <div key={ex.id} className="flex items-start gap-2">
                <div className="flex-1 space-y-1">
                  <p className="text-sm">{ex.text}</p>
                  <p className="text-sm text-muted-foreground">{ex.translation}</p>
                </div>
                <Badge variant="outline" className="text-xs shrink-0">
                  {ex.source === "AI" ? "AI" : "Mine"}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {word.card && (
        <Card>
          <CardHeader><CardTitle className="text-base">Card stats</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-muted-foreground">Reviews</p>
              <p className="font-medium">{word.card.reviewCount}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Next review</p>
              <p className="font-medium">
                {word.card.nextReviewAt <= new Date()
                  ? "Now"
                  : word.card.nextReviewAt.toLocaleDateString("en")}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Interval</p>
              <p className="font-medium">{pluralize(word.card.interval, "day")}</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
