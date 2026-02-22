import { auth, signOut } from "@/lib/auth"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

export async function Header() {
  const session = await auth()

  return (
    <header className="h-14 border-b flex items-center justify-end px-6 gap-3 shrink-0">
      {session?.user && (
        <>
          <Avatar className="h-8 w-8">
            <AvatarImage src={session.user.image ?? ""} />
            <AvatarFallback>{session.user.name?.[0] ?? "U"}</AvatarFallback>
          </Avatar>
          <span className="text-sm text-muted-foreground">{session.user.email}</span>
          <form
            action={async () => {
              "use server"
              await signOut({ redirectTo: "/login" })
            }}
          >
            <Button variant="outline" size="sm" type="submit">
              Выйти
            </Button>
          </form>
        </>
      )}
    </header>
  )
}
