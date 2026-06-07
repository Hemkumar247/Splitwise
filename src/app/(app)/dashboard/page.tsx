import { Activity, ReceiptText, Users, WalletCards } from "lucide-react";
import { BalanceList } from "@/components/dashboard/balance-list";
import { ActivityFeed } from "@/components/dashboard/activity-feed";
import { GroupGrid } from "@/components/dashboard/group-grid";
import { MetricCard } from "@/components/dashboard/metric-card";
import { MotionFade } from "@/components/shared/motion-fade";
import { PageHeader } from "@/components/shared/page-header";
import { formatCurrency } from "@/lib/format";
import { getDashboardData } from "@/lib/data";
import { requireProfile } from "@/lib/session";

export default async function DashboardPage() {
  const { profile, supabase } = await requireProfile();
  const { groups, metrics, suggestions } = await getDashboardData(
    supabase,
    profile.id,
  );

  return (
    <div className="space-y-5 sm:space-y-8">
      <PageHeader
        eyebrow="Financial overview"
        title={`Welcome back, ${profile.full_name?.split(" ")[0] ?? "there"}`}
        description="Keep tabs on who owes whom, track your recent activity, and jump into the groups that need attention."
      />

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        <MetricCard
          label="Total Owed to You"
          value={formatCurrency(metrics.totalOwed, profile.preferred_currency)}
          hint="Net amount your friends and groups should settle with you."
          icon={ReceiptText}
          tone="success"
        />
        <MetricCard
          label="Total You Owe"
          value={formatCurrency(metrics.totalOwing, profile.preferred_currency)}
          hint="Outstanding amount you still need to pay across every split."
          icon={Activity}
          tone="danger"
        />
        <MetricCard
          label="Groups Count"
          value={String(metrics.groupsCount)}
          hint="Shared spaces with active members, expenses, and settlement suggestions."
          icon={WalletCards}
          tone="warning"
        />
        <MetricCard
          label="Friends Count"
          value={String(metrics.friendsCount)}
          hint={`Your personal Expense ID is ${profile.expense_id}.`}
          icon={Users}
          tone="primary"
        />
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.55fr_0.95fr]">
        <MotionFade>
          <ActivityFeed items={metrics.recentActivity} />
        </MotionFade>
        <MotionFade>
          <BalanceList items={suggestions} />
        </MotionFade>
      </section>

      <MotionFade>
        <GroupGrid groups={groups} />
      </MotionFade>
    </div>
  );
}
