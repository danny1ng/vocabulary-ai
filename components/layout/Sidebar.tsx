"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { navItems } from "@/components/layout/nav-items"

export function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="hidden w-60 border-r h-svh flex-col p-4 gap-1 shrink-0 md:flex">
      <div className="mb-6 px-2">
        <h1 className="text-lg font-bold">Vocabulary AI</h1>
      </div>
      {navItems.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className={cn(
            "flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors",
            pathname === href
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground hover:bg-muted"
          )}
        >
          <Icon size={18} />
          {label}
        </Link>
      ))}
    </aside>
  )
}
