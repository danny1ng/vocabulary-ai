import { GroupForm } from "@/components/groups/GroupForm"

export default function NewGroupPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">New group</h2>
        <p className="text-muted-foreground">Create a group to organize your words</p>
      </div>
      <GroupForm />
    </div>
  )
}
