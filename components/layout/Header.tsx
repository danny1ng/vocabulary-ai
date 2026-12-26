import { auth, signOut } from "@/lib/auth"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { MobileMenu } from "@/components/layout/MobileMenu"
import { ThemeToggle } from "@/components/theme/theme-toggle"

export async function Header() {
  const session = await auth()

  return (
    <header className="h-14 border-b flex items-center justify-between px-3 md:px-6 gap-3 shrink-0 sticky top-0 bg-background z-30">
      <div className="flex items-center gap-2 md:hidden">
        <MobileMenu />
        <span className="text-sm font-semibold">Vocabulary AI</span>
      </div>

      {session?.user && (
        <div className="ml-auto flex items-center gap-2 md:gap-3">
          <ThemeToggle />
          <Avatar className="h-8 w-8">
            <AvatarImage src={session.user.image ?? ""} />
            <AvatarFallback>{session.user.name?.[0] ?? "U"}</AvatarFallback>
          </Avatar>
          <span className="hidden lg:inline text-sm text-muted-foreground">{session.user.email}</span>
          <form
            action={async () => {
              "use server"
              await signOut({ redirectTo: "/login" })
            }}
          >
            <Button variant="outline" size="sm" type="submit" className="h-8 px-3">
              Sign out
            </Button>
          </form>
        </div>
      )}
    </header>
  )
}
