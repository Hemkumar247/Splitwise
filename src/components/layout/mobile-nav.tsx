"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, LogOut, ChevronRight } from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import { appNavigation } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { ProfileRow } from "@/types/app";

type MobileNavProps = {
  profile: ProfileRow;
};

export function MobileNav({ profile }: MobileNavProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const displayName = profile.full_name ?? profile.email;

  // Close drawer on route change
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Prevent body scroll when drawer is open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      {/* Hamburger button — visible only on small screens */}
      <button
        type="button"
        id="mobile-menu-toggle"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="glass-panel flex size-11 items-center justify-center rounded-full text-muted-foreground transition hover:text-foreground lg:hidden"
      >
        {open ? <X className="size-5" /> : <Menu className="size-5" />}
      </button>

      {/* Backdrop */}
      <div
        aria-hidden
        onClick={() => setOpen(false)}
        className={cn(
          "fixed inset-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity duration-300 lg:hidden",
          open ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0",
        )}
      />

      {/* Slide-in drawer */}
      <aside
        aria-label="Mobile navigation"
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[min(88vw,320px)] flex-col gap-0 overflow-y-auto",
          "glass-panel-strong rounded-r-[2rem] p-5 shadow-[0_30px_80px_rgba(0,0,0,0.35)]",
          "transition-transform duration-300 ease-in-out lg:hidden",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div className="space-y-1">
            <Badge variant="accent">Expense ID ready</Badge>
            <p className="text-xl font-semibold tracking-[-0.04em]">SplitFlow</p>
          </div>
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
            className="glass-panel flex size-9 items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 space-y-1">
          {appNavigation.map(({ href, icon: Icon, label }) => {
            const active =
              pathname === href || (href !== "/dashboard" && pathname.startsWith(href));

            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-3 rounded-2xl px-4 py-3.5 text-sm font-medium transition",
                  active
                    ? "bg-white/75 text-foreground shadow-[0_18px_40px_rgba(56,80,125,0.14)] dark:bg-white/10"
                    : "text-muted-foreground hover:bg-white/45 hover:text-foreground dark:hover:bg-white/6",
                )}
              >
                <Icon className="size-4 shrink-0" />
                <span className="flex-1">{label}</span>
                {active && <ChevronRight className="size-3.5 opacity-50" />}
              </Link>
            );
          })}
        </nav>

        {/* User card at bottom */}
        <div className="mt-6 space-y-4 rounded-[1.8rem] border border-border/70 bg-white/35 p-4 dark:bg-white/5">
          <div className="flex items-center gap-3">
            <Avatar className="size-10 shrink-0">
              <AvatarImage src={profile.avatar_url ?? undefined} alt={displayName} />
              <AvatarFallback>{displayName.slice(0, 2).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{displayName}</p>
              <p className="truncate font-mono text-xs text-muted-foreground">
                {profile.expense_id}
              </p>
            </div>
          </div>
          <form action={logoutAction}>
            <Button type="submit" variant="secondary" className="w-full justify-start">
              <LogOut className="size-4" />
              Sign out
            </Button>
          </form>
        </div>
      </aside>
    </>
  );
}
