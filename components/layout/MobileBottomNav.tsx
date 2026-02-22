"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { navItems } from "@/components/layout/nav-items"
import { cn } from "@/lib/utils"

export function MobileBottomNav() {
  const pathname = usePathname()

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 backdrop-blur md:hidden">
      <div className="mx-auto grid h-16 max-w-md grid-cols-4">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 text-[11px] transition-colors",
                active ? "text-primary" : "text-muted-foreground"
              )}
            >
              <Icon size={18} />
              <span className="max-w-[72px] truncate leading-none">{label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
