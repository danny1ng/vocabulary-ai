import Link from "next/link"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Button } from "@/components/ui/button"
import { GroupList } from "@/components/groups/GroupList"
import { Plus } from "lucide-react"
import { pluralize } from "@/lib/utils"

export default async function GroupsPage() {
  const session = await auth()
  const userId = session!.user!.id!

  const groups = await prisma.group.findMany({
    where: { userId },
    include: { _count: { select: { words: true } } },
    orderBy: { createdAt: "desc" },
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Groups</h2>
          <p className="text-muted-foreground">{pluralize(groups.length, "group")}</p>
        </div>
        <Button asChild>
          <Link href="/groups/new">
            <Plus size={16} className="mr-2" /> New group
          </Link>
        </Button>
      </div>
      <GroupList groups={groups} />
    </div>
  )
}
