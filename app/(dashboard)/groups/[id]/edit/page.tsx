import { notFound } from "next/navigation"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { GroupForm } from "@/components/groups/GroupForm"

type Params = { params: Promise<{ id: string }> }

export default async function EditGroupPage({ params }: Params) {
  const session = await auth()
  const userId = session!.user!.id!
  const { id } = await params

  const group = await prisma.group.findFirst({
    where: { id, userId },
    select: { id: true, name: true, description: true },
  })

  if (!group) notFound()

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Редактировать группу</h2>
        <p className="text-muted-foreground">{group.name}</p>
      </div>
      <GroupForm initialData={{ ...group, description: group.description ?? undefined }} />
    </div>
  )
}
