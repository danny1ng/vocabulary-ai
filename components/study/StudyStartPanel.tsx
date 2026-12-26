"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { GraduationCap } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { parseStudyMode, type StudyMode } from "@/lib/study-mode"
import { pluralize } from "@/lib/utils"

type GroupSummary = {
  id: string
  name: string
  totalWords: number
  dueCount: number
}

const MODE_LABELS: Record<StudyMode, string> = {
  forward: "Target → Native",
  reverse: "Native → Target",
  mixed: "Mixed",
}

function buildSessionHref(mode: StudyMode, groupId?: string): string {
  const params = new URLSearchParams({ mode })
  if (groupId) params.set("groupId", groupId)
  return `/study/session?${params.toString()}`
}

export function StudyStartPanel({
  totalDue,
  groups,
}: {
  totalDue: number
  groups: GroupSummary[]
}) {
  const [mode, setMode] = useState<StudyMode>("forward")
  const allWordsHref = useMemo(() => buildSessionHref(mode), [mode])

  return (
    <div className="space-y-6">
      <div className="max-w-sm space-y-2">
        <p className="text-sm font-medium">Session mode</p>
        <Select value={mode} onValueChange={(value) => setMode(parseStudyMode(value))}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="forward">{MODE_LABELS.forward}</SelectItem>
            <SelectItem value="reverse">{MODE_LABELS.reverse}</SelectItem>
            <SelectItem value="mixed">{MODE_LABELS.mixed}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card className={totalDue > 0 ? "border-primary/50 bg-primary/5" : ""}>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center justify-between">
            <span>All words</span>
            {totalDue > 0 && <Badge>{totalDue} due</Badge>}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Button asChild disabled={totalDue === 0}>
            <Link href={allWordsHref}>
              <GraduationCap size={16} className="mr-2" />
              {totalDue > 0 ? `Start (${pluralize(totalDue, "word")})` : "No words to review"}
            </Link>
          </Button>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {groups.map((g) => (
          <Card key={g.id} className={g.dueCount > 0 ? "border-primary/30" : ""}>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center justify-between">
                <span>{g.name}</span>
                {g.dueCount > 0 && <Badge variant="secondary">{g.dueCount}</Badge>}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-3">{pluralize(g.totalWords, "word")}</p>
              <Button asChild size="sm" variant="outline" disabled={g.dueCount === 0}>
                <Link href={buildSessionHref(mode, g.id)}>
                  <GraduationCap size={14} className="mr-2" />
                  {g.dueCount > 0 ? "Study" : "All reviewed"}
                </Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
