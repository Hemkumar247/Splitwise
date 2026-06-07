import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { formatCurrency } from "@/lib/format";
import type { BalanceSummary } from "@/types/app";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type BalanceListProps = {
  items: BalanceSummary[];
};

export function BalanceList({ items }: BalanceListProps) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Settlement Suggestions</CardTitle>
        <CardDescription>
          Optimized balances after netting expenses and settlements.
        </CardDescription>
      </CardHeader>
      <div className="space-y-2 sm:space-y-3">
        {items.length === 0 ? (
          <p className="rounded-[1.4rem] border border-dashed border-border/70 px-4 py-6 text-xs sm:text-sm text-muted-foreground">
            You are all settled up right now.
          </p>
        ) : null}
        {items.map((item) => (
          <div
            key={`${item.counterparty.id}-${item.direction}`}
            className="glass-panel flex flex-col gap-2 rounded-[1.4rem] sm:rounded-[1.6rem] p-3 sm:p-4"
          >
            {/* Top row: icon + name */}
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="flex size-8 sm:size-10 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl bg-white/55 dark:bg-white/6">
                {item.direction === "owed_to_you" ? (
                  <ArrowDownLeft className="size-3.5 sm:size-4 text-success" />
                ) : (
                  <ArrowUpRight className="size-3.5 sm:size-4 text-danger" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">
                  {item.counterparty.full_name ?? item.counterparty.email}
                </p>
                <p className="truncate font-mono text-xs text-muted-foreground">
                  {item.counterparty.expense_id}
                </p>
              </div>
            </div>

            {/* Bottom row: badge */}
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">
                {item.direction === "owed_to_you" ? "Owes you" : "You owe"}
              </p>
              <Badge
                variant={item.direction === "owed_to_you" ? "success" : "danger"}
                className="text-xs"
              >
                {formatCurrency(item.amount, item.counterparty.preferred_currency)}
              </Badge>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
