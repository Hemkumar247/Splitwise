import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { GroupSummary } from "@/types/app";

type GroupGridProps = {
  groups: GroupSummary[];
};

export function GroupGrid({ groups }: GroupGridProps) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Your Groups</CardTitle>
        <CardDescription>
          Group balances, member lists, and shared expenses in one place.
        </CardDescription>
      </CardHeader>
      <div className="grid gap-3 sm:gap-4 sm:grid-cols-2">
        {groups.length === 0 ? (
          <div className="col-span-full rounded-[1.4rem] border border-dashed border-border/70 px-4 py-8 text-xs sm:text-sm text-muted-foreground">
            You have not created any groups yet. Start with a trip, apartment, or monthly household budget.
          </div>
        ) : null}
        {groups.map(({ group, memberCount, members }) => (
          <Link
            key={group.id}
            href={`/group/${group.id}`}
            className="glass-panel panel-hover rounded-[1.4rem] sm:rounded-[1.8rem] p-4 sm:p-5 block"
          >
            {/* Header row */}
            <div className="mb-3 flex items-start justify-between gap-2">
              <p className="flex-1 min-w-0 truncate text-sm sm:text-base font-semibold">
                {group.name}
              </p>
              <ArrowUpRight className="size-4 shrink-0 text-primary mt-0.5" />
            </div>

            {/* Description */}
            <p className="mb-4 line-clamp-2 text-xs sm:text-sm text-muted-foreground">
              {group.description || "No description yet."}
            </p>

            {/* Footer */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex -space-x-2">
                {members.slice(0, 4).map((member) => (
                  <div
                    key={member.membershipId}
                    className="flex size-8 sm:size-10 items-center justify-center rounded-xl sm:rounded-2xl border border-background/70 bg-gradient-to-br from-primary/25 to-accent/25 text-xs sm:text-sm font-semibold"
                  >
                    {(member.profile.full_name ?? member.profile.email)
                      .slice(0, 1)
                      .toUpperCase()}
                  </div>
                ))}
              </div>
              <Badge variant="neutral" className="text-xs shrink-0">
                {memberCount} members
              </Badge>
            </div>
          </Link>
        ))}
      </div>
    </Card>
  );
}
