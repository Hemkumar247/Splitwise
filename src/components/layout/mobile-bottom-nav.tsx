"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  WalletCards,
  ReceiptText,
  CircleUserRound,
} from "lucide-react";
import { cn } from "@/lib/utils";

const bottomNavItems = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/friends", label: "Friends", icon: Users },
  { href: "/groups", label: "Groups", icon: WalletCards },
  { href: "/expenses", label: "Expenses", icon: ReceiptText },
  { href: "/profile", label: "Profile", icon: CircleUserRound },
];

export function MobileBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Bottom navigation"
      className="fixed bottom-0 inset-x-0 z-50 lg:hidden"
    >
      {/* Frosted bar */}
      <div className="glass-panel-strong mx-3 mb-3 rounded-[1.8rem] border border-border/70 px-2 py-2 surface-ring">
        <ul className="flex items-center justify-around">
          {bottomNavItems.map(({ href, label, icon: Icon }) => {
            const active =
              pathname === href || (href !== "/dashboard" && pathname.startsWith(href));

            return (
              <li key={href} className="flex-1">
                <Link
                  href={href}
                  aria-label={label}
                  className={cn(
                    "flex flex-col items-center gap-1 rounded-2xl px-2 py-2 text-[10px] font-medium transition",
                    active
                      ? "bg-white/70 text-primary shadow-[0_4px_16px_rgba(79,140,255,0.18)] dark:bg-white/10"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon className="size-5" />
                  <span>{label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
