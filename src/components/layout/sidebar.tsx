"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import { appNavigation } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ProfileRow } from "@/types/app";

type SidebarProps = {
  profile: ProfileRow;
};

export function Sidebar({ profile }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="glass-panel-strong hidden h-[calc(100vh-2rem)] w-72 flex-col rounded-[2rem] p-5 lg:flex">
      <div className="mb-10 space-y-3">
        <Badge variant="accent">Expense ID ready</Badge>
        <div>
          <p className="text-2xl font-semibold tracking-[-0.04em]">SplitFlow</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Modern expense splitting with secure Supabase-backed balances.
          </p>
        </div>
      </div>

      <nav className="space-y-2">
        {appNavigation.map(({ href, icon: Icon, label }) => {
          const active =
            pathname === href || (href !== "/dashboard" && pathname.startsWith(href));

          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition",
                active
                  ? "bg-white/75 text-foreground shadow-[0_18px_40px_rgba(56,80,125,0.14)] dark:bg-white/10"
                  : "text-muted-foreground hover:bg-white/45 hover:text-foreground dark:hover:bg-white/6",
              )}
            >
              <Icon className="size-4" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto space-y-4 rounded-[1.8rem] border border-border/70 bg-white/35 p-4 dark:bg-white/5">
        <div>
          <p className="text-sm font-semibold">
            {profile.full_name ?? profile.email}
          </p>
          <p className="mt-1 font-mono text-xs text-muted-foreground">
            {profile.expense_id}
          </p>
        </div>
        <form action={logoutAction}>
          <Button type="submit" variant="secondary" className="w-full justify-start">
            <LogOut className="size-4" />
            Sign out
          </Button>
        </form>
      </div>
    </aside>
  );
}
