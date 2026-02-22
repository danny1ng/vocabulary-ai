import { GroupForm } from "@/components/groups/GroupForm"

export default function NewGroupPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Новая группа</h2>
        <p className="text-muted-foreground">Создайте группу для организации слов</p>
      </div>
      <GroupForm />
    </div>
  )
}
