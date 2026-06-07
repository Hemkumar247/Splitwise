import { Bell, Search, Sparkles } from "lucide-react";
import { CopyButton } from "@/components/shared/copy-button";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { MobileNav } from "@/components/layout/mobile-nav";
import type { ProfileRow } from "@/types/app";

type TopbarProps = {
  profile: ProfileRow;
};

export function Topbar({ profile }: TopbarProps) {
  const displayName = profile.full_name ?? profile.email;

  return (
    <header className="glass-panel-strong sticky top-4 z-40 rounded-[2rem] border border-border/70 px-4 py-3 surface-ring sm:px-5 sm:py-4">
      <div className="flex items-center gap-3">
        {/* Mobile hamburger — rendered client-side */}
        <MobileNav profile={profile} />

        {/* Brand mark — hidden on mobile when sidebar is visible (lg+) */}
        <div className="flex items-center gap-3 lg:hidden">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary via-primary to-accent text-primary-foreground shadow-[0_18px_35px_rgba(79,140,255,0.25)]">
            <Sparkles className="size-4" />
          </div>
          <p className="text-sm font-semibold tracking-tight text-foreground">SplitFlow</p>
        </div>

        {/* Brand mark — desktop only (already shown in sidebar) */}
        <div className="hidden items-center gap-4 lg:flex">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary via-primary to-accent text-primary-foreground shadow-[0_18px_35px_rgba(79,140,255,0.25)]">
            <Sparkles className="size-5" />
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.28em] text-primary">SplitFlow</p>
            <p className="text-sm text-muted-foreground">
              Premium expense coordination without phone numbers.
            </p>
          </div>
        </div>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Right section — search + controls */}
        <div className="flex items-center gap-2 lg:gap-3">
          {/* Search — hidden on very small screens, shown from sm */}
          <div className="relative hidden sm:block sm:w-48 md:w-64 lg:w-80">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-11 text-sm"
              placeholder="Search by Expense ID…"
            />
          </div>

          <CopyButton value={profile.expense_id} />
          <ThemeToggle />

          <button
            type="button"
            className="glass-panel flex size-10 items-center justify-center rounded-full text-muted-foreground sm:size-11"
            aria-label="Notifications"
            id="notifications-button"
          >
            <Bell className="size-4" />
          </button>

          {/* Avatar + name pill */}
          <div className="glass-panel flex items-center gap-2 rounded-full px-2.5 py-1.5 sm:gap-3 sm:px-3 sm:py-2">
            <Avatar className="size-8 sm:size-10">
              <AvatarImage src={profile.avatar_url ?? undefined} alt={displayName} />
              <AvatarFallback>{displayName.slice(0, 2).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="hidden min-w-0 sm:block">
              <p className="truncate text-sm font-semibold">{displayName}</p>
              <p className="truncate font-mono text-xs text-muted-foreground">
                {profile.expense_id}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile-only search bar (below main row on xs screens) */}
      <div className="mt-3 sm:hidden">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-11 text-sm"
            placeholder="Search by Expense ID…"
          />
        </div>
      </div>
    </header>
  );
}
