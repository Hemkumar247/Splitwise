import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import type { ProfileRow } from "@/types/app";

type AppShellProps = {
  children: React.ReactNode;
  profile: ProfileRow;
};

export function AppShell({ children, profile }: AppShellProps) {
  return (
    <div className="mx-auto flex min-h-screen max-w-[1600px] gap-6 px-3 py-3 sm:px-4 sm:py-4 lg:px-6">
      {/* Desktop sidebar — hidden on mobile */}
      <Sidebar profile={profile} />

      {/* Main content column */}
      <div className="flex min-w-0 flex-1 flex-col gap-4 sm:gap-6">
        <Topbar profile={profile} />
        {/* Extra bottom padding on mobile for the bottom nav bar */}
        <main className="pb-24 sm:pb-28 lg:pb-10">{children}</main>
      </div>

      {/* Mobile bottom navigation — visible only on < lg */}
      <MobileBottomNav />
    </div>
  );
}
