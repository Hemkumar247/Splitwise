"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { HandCoins } from "lucide-react";
import { toast } from "sonner";
import { recordSettlementAction } from "@/app/actions/settlements";
import { SubmitButton } from "@/components/shared/submit-button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatCalendarDate, formatCurrency } from "@/lib/format";
import type { ProfileSummary, SettlementItem } from "@/types/app";

type SettlementComposerProps = {
  currencyCode: string;
  defaultGroupId?: string | null;
  participants: ProfileSummary[];
  settlements: SettlementItem[];
};

export function SettlementComposer({
  currencyCode,
  defaultGroupId = null,
  participants,
  settlements,
}: SettlementComposerProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [payerId, setPayerId] = useState(participants[0]?.id ?? "");
  const [receiverId, setReceiverId] = useState(participants[1]?.id ?? participants[0]?.id ?? "");

  async function handleAction(formData: FormData) {
    formData.set("groupId", defaultGroupId ?? "");

    startTransition(async () => {
      const result = await recordSettlementAction(formData);

      if (!result.ok) {
        toast.error(result.message);
        return;
      }

      toast.success(result.message);
      router.refresh();
    });
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[0.92fr_1.08fr]">
      <Card className="h-fit">
        <CardHeader>
          <CardTitle>Record settlement</CardTitle>
          <CardDescription>
            Capture real-world repayments so your outstanding balances stay accurate.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={handleAction} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="payerId">Paid by</Label>
              <select
                id="payerId"
                name="payerId"
                value={payerId}
                onChange={(event) => setPayerId(event.target.value)}
                className="flex h-11 w-full rounded-2xl border border-border/80 bg-white/55 px-4 text-sm outline-none dark:bg-white/6"
              >
                {participants.map((participant) => (
                  <option key={participant.id} value={participant.id}>
                    {participant.full_name ?? participant.email}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="receiverId">Received by</Label>
              <select
                id="receiverId"
                name="receiverId"
                value={receiverId}
                onChange={(event) => setReceiverId(event.target.value)}
                className="flex h-11 w-full rounded-2xl border border-border/80 bg-white/55 px-4 text-sm outline-none dark:bg-white/6"
              >
                {participants.map((participant) => (
                  <option key={participant.id} value={participant.id}>
                    {participant.full_name ?? participant.email}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="amount">Amount</Label>
                <Input
                  id="amount"
                  name="amount"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="settledAt">Settlement date</Label>
                <Input
                  id="settledAt"
                  name="settledAt"
                  type="date"
                  defaultValue={new Date().toISOString().slice(0, 10)}
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="note">Note</Label>
              <Input id="note" name="note" placeholder="Bank transfer, cash, UPI, etc." />
            </div>

            <SubmitButton className="w-full" busyLabel="Recording settlement...">
              <HandCoins className="size-4" />
              Save settlement
            </SubmitButton>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Settlement history</CardTitle>
          <CardDescription>Every repayment recorded for this scope.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {settlements.length === 0 ? (
            <p className="rounded-[1.6rem] border border-dashed border-border/70 px-4 py-6 text-sm text-muted-foreground">
              No settlements recorded yet.
            </p>
          ) : null}

          {settlements.map((item) => (
            <div key={item.settlement.id} className="glass-panel rounded-[1.4rem] sm:rounded-[1.7rem] p-3 sm:p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">
                    {item.payer.full_name ?? item.payer.email}{" paid "}
                    {item.receiver.full_name ?? item.receiver.email}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {item.settlement.note || "Settlement recorded"}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <Badge variant="success" className="text-xs">
                    {formatCurrency(item.settlement.amount, currencyCode)}
                  </Badge>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatCalendarDate(item.settlement.settled_at)}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
