import Link from "next/link";
import { CheckCircle2, HandCoins } from "lucide-react";
import { formatCurrency, formatRelativeTime } from "@/lib/format";
import type { ActivityItem } from "@/types/app";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type ActivityFeedProps = {
  items: ActivityItem[];
};

export function ActivityFeed({ items }: ActivityFeedProps) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Recent Activity</CardTitle>
        <CardDescription>
          Fresh updates from your friends, groups, and settlements.
        </CardDescription>
      </CardHeader>

      <div className="space-y-2 sm:space-y-3">
        {items.length === 0 ? (
          <p className="rounded-[1.4rem] border border-dashed border-border/70 px-4 py-6 text-xs sm:text-sm text-muted-foreground">
            Activity will appear here after you add friends, create groups, or
            split your first expense.
          </p>
        ) : null}

        {items.map((item) => (
          <Link
            key={item.id}
            href={item.href}
            className="glass-panel panel-hover block rounded-[1.4rem] sm:rounded-[1.7rem] p-3 sm:p-4 transition-all"
          >
            {/* Row 1 — icon · title · time */}
            <div className="flex items-center gap-2.5 sm:gap-3">
              {/* Icon bubble */}
              <div
                className={cn(
                  "flex size-8 sm:size-10 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl",
                  item.type === "settlement"
                    ? "bg-success/10 text-success"
                    : "bg-primary/10 text-primary",
                )}
              >
                {item.type === "settlement" ? (
                  <CheckCircle2 className="size-3.5 sm:size-4" />
                ) : (
                  <HandCoins className="size-3.5 sm:size-4" />
                )}
              </div>

              {/* Title — takes remaining space, hard-truncates */}
              <p className="min-w-0 flex-1 truncate text-sm font-semibold leading-snug">
                {item.title}
              </p>

              {/* Timestamp — pinned right, never wraps */}
              <span className="shrink-0 text-[10px] sm:text-xs text-muted-foreground">
                {formatRelativeTime(item.timestamp)}
              </span>
            </div>

            {/* Row 2 — subtitle on left, badge on right */}
            <div className="mt-2 flex items-center justify-between gap-2 pl-[calc(2rem+0.625rem)] sm:pl-[calc(2.5rem+0.75rem)]">
              {/* Subtitle */}
              <p className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
                {item.subtitle}
              </p>

              {/* Amount badge — always visible, never pushed off-screen */}
              <Badge
                variant={
                  item.direction === "owed_to_you"
                    ? "success"
                    : item.direction === "you_owe"
                      ? "danger"
                      : "neutral"
                }
                className="shrink-0 text-[10px] sm:text-xs px-2 py-0.5"
              >
                {formatCurrency(item.amount, item.currencyCode)}
              </Badge>
            </div>
          </Link>
        ))}
      </div>
    </Card>
  );
}
