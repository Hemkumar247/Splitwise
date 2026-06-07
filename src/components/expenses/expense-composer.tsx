"use client";

import { useDeferredValue, useMemo, useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, ReceiptText, Search } from "lucide-react";
import { toast } from "sonner";
import { createExpenseAction } from "@/app/actions/expenses";
import { EmptyState } from "@/components/shared/empty-state";
import { SubmitButton } from "@/components/shared/submit-button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatCalendarDate, formatCurrency } from "@/lib/format";
import { splitTypeOptions } from "@/lib/constants";
import type { ExpenseItem, GroupSummary, ProfileSummary } from "@/types/app";

type ExpenseComposerProps = {
  currencyCode: string;
  currentUserId: string;
  defaultGroupId?: string | null;
  expenses: ExpenseItem[];
  groups?: GroupSummary[];
  participants: ProfileSummary[];
  title: string;
};

type OptimisticExpense = ExpenseItem & {
  optimistic?: boolean;
};

function normalizeShares(
  participantIds: string[],
  splitType: "equal" | "percentage" | "exact",
  manualValues: Record<string, string>,
) {
  return participantIds.map((participantId) => ({
    participantId,
    shareAmount:
      splitType === "exact" ? Number(manualValues[participantId] || 0) : undefined,
    sharePercentage:
      splitType === "percentage"
        ? Number(manualValues[participantId] || 0)
        : undefined,
  }));
}

export function ExpenseComposer({
  currencyCode,
  currentUserId,
  defaultGroupId = null,
  expenses,
  groups = [],
  participants,
  title,
}: ExpenseComposerProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [selectedGroupId, setSelectedGroupId] = useState<string>(defaultGroupId ?? "");
  const [selectedParticipantIds, setSelectedParticipantIds] = useState<string[]>(
    participants.length > 1
      ? participants.map((participant) => participant.id)
      : participants.map((participant) => participant.id),
  );
  const [splitType, setSplitType] = useState<"equal" | "percentage" | "exact">("equal");
  const [paidBy, setPaidBy] = useState(currentUserId);
  const [manualValues, setManualValues] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);

  const [optimisticExpenses, addOptimisticExpense] = useOptimistic<
    OptimisticExpense[],
    OptimisticExpense
  >(
    expenses,
    (currentExpenses, optimisticExpense: OptimisticExpense) => [
      optimisticExpense,
      ...currentExpenses,
    ],
  );

  const visibleExpenses = useMemo(() => {
    const normalizedQuery = deferredSearch.trim().toLowerCase();

    if (!normalizedQuery) {
      return optimisticExpenses;
    }

    return optimisticExpenses.filter((item) =>
      `${item.expense.description} ${item.paidBy.full_name ?? item.paidBy.email}`
        .toLowerCase()
        .includes(normalizedQuery),
    );
  }, [deferredSearch, optimisticExpenses]);

  function handleParticipantToggle(participantId: string) {
    setSelectedParticipantIds((current) => {
      if (current.includes(participantId)) {
        if (current.length <= 2) {
          toast.error("An expense needs at least two participants.");
          return current;
        }

        return current.filter((id) => id !== participantId);
      }

      return [...current, participantId];
    });
  }

  async function handleAction(formData: FormData) {
    const participantPayload = normalizeShares(
      selectedParticipantIds,
      splitType,
      manualValues,
    );

    formData.set("participants", JSON.stringify(participantPayload));
    formData.set("splitType", splitType);
    formData.set("groupId", selectedGroupId);

    const amount = Number(formData.get("amount") ?? 0);
    const description = String(formData.get("description") ?? "");
    const expenseDate = new Date(
      String(formData.get("expenseDate") ?? new Date().toISOString()),
    ).toISOString();
    const payer = participants.find((participant) => participant.id === paidBy);

    startTransition(async () => {
      addOptimisticExpense({
        expense: {
          amount,
          bill_path: null,
          created_at: new Date().toISOString(),
          created_by: currentUserId,
          currency_code: currencyCode,
          description,
          expense_date: expenseDate,
          group_id: selectedGroupId || null,
          id: crypto.randomUUID(),
          notes: String(formData.get("notes") ?? "") || null,
          paid_by: paidBy,
          split_type: splitType,
          updated_at: new Date().toISOString(),
        },
        optimistic: true,
        paidBy: payer ?? participants[0]!,
        participants: selectedParticipantIds.map((participantId) => ({
          id: crypto.randomUUID(),
          participantId,
          profile: participants.find((participant) => participant.id === participantId)!,
          settledAmount: 0,
          shareAmount:
            splitType === "exact"
              ? Number(manualValues[participantId] || 0)
              : splitType === "percentage"
                ? (amount * Number(manualValues[participantId] || 0)) / 100
                : amount / Math.max(selectedParticipantIds.length, 1),
          sharePercentage:
            splitType === "percentage"
              ? Number(manualValues[participantId] || 0)
              : null,
        })),
      });

      const result = await createExpenseAction(formData);

      if (!result.ok) {
        toast.error(result.message);
        router.refresh();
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
          <CardTitle>{title}</CardTitle>
          <CardDescription>
            Add a bill, pick the payer, and choose how every participant should share the amount.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={handleAction} className="space-y-5">
            {groups.length > 0 && !defaultGroupId ? (
              <div className="space-y-2">
                <Label htmlFor="groupId">Group</Label>
                <select
                  id="groupId"
                  name="groupId"
                  value={selectedGroupId}
                  onChange={(event) => setSelectedGroupId(event.target.value)}
                  className="flex h-11 w-full rounded-2xl border border-border/80 bg-white/55 px-4 text-sm outline-none dark:bg-white/6"
                >
                  <option value="">Direct expense with friends</option>
                  {groups.map(({ group }) => (
                    <option key={group.id} value={group.id}>
                      {group.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Input
                id="description"
                name="description"
                placeholder="Weekend groceries"
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="amount">Amount</Label>
                <Input
                  id="amount"
                  name="amount"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="expenseDate">Expense date</Label>
                <Input
                  id="expenseDate"
                  name="expenseDate"
                  type="date"
                  defaultValue={new Date().toISOString().slice(0, 10)}
                  required
                />
              </div>
            </div>

            <input type="hidden" name="currencyCode" value={currencyCode} />

            <div className="space-y-3">
              <Label>Split type</Label>
              <div className="grid gap-3">
                {splitTypeOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setSplitType(option.value)}
                    className={`rounded-[1.5rem] border p-4 text-left transition ${
                      splitType === option.value
                        ? "border-primary/35 bg-primary/10"
                        : "border-border/70 bg-white/35 dark:bg-white/4"
                    }`}
                  >
                    <p className="font-medium">{option.label}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {option.description}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <Label>Participants</Label>
              <div className="grid gap-3">
                {participants.map((participant) => {
                  const active = selectedParticipantIds.includes(participant.id);

                  return (
                    <button
                      key={participant.id}
                      type="button"
                      onClick={() => handleParticipantToggle(participant.id)}
                      className={`rounded-[1.5rem] border px-4 py-3 text-left transition ${
                        active
                          ? "border-primary/35 bg-primary/10"
                          : "border-border/70 bg-white/35 dark:bg-white/4"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p className="font-medium">
                            {participant.full_name ?? participant.email}
                          </p>
                          <p className="font-mono text-xs text-muted-foreground">
                            {participant.expense_id}
                          </p>
                        </div>
                        {active ? <Badge variant="accent">Included</Badge> : null}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="paidBy">Paid by</Label>
              <select
                id="paidBy"
                name="paidBy"
                value={paidBy}
                onChange={(event) => setPaidBy(event.target.value)}
                className="flex h-11 w-full rounded-2xl border border-border/80 bg-white/55 px-4 text-sm outline-none dark:bg-white/6"
              >
                {participants
                  .filter((participant) => selectedParticipantIds.includes(participant.id))
                  .map((participant) => (
                    <option key={participant.id} value={participant.id}>
                      {participant.full_name ?? participant.email}
                    </option>
                  ))}
              </select>
            </div>

            {splitType !== "equal" ? (
              <div className="space-y-3">
                <Label>
                  {splitType === "percentage"
                    ? "Percentages"
                    : "Exact share amounts"}
                </Label>
                <div className="grid gap-3">
                  {participants
                    .filter((participant) =>
                      selectedParticipantIds.includes(participant.id),
                    )
                    .map((participant) => (
                      <div
                        key={participant.id}
                        className="rounded-[1.5rem] border border-border/70 bg-white/35 px-4 py-3 dark:bg-white/4"
                      >
                        <div className="mb-2 flex items-center justify-between gap-4">
                          <p className="text-sm font-medium">
                            {participant.full_name ?? participant.email}
                          </p>
                          <span className="font-mono text-xs text-muted-foreground">
                            {participant.expense_id}
                          </span>
                        </div>
                        <Input
                          type="number"
                          step={splitType === "percentage" ? "0.1" : "0.01"}
                          min="0"
                          value={manualValues[participant.id] ?? ""}
                          onChange={(event) =>
                            setManualValues((current) => ({
                              ...current,
                              [participant.id]: event.target.value,
                            }))
                          }
                          placeholder={splitType === "percentage" ? "0" : "0.00"}
                        />
                      </div>
                    ))}
                </div>
              </div>
            ) : null}

            <div className="space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                name="notes"
                placeholder="Optional context, links, or memo for the group"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="bill">Bill or receipt</Label>
              <Input id="bill" name="bill" type="file" accept=".png,.jpg,.jpeg,.pdf" />
            </div>

            <SubmitButton className="w-full" busyLabel="Saving expense...">
              <Plus className="size-4" />
              Split expense
            </SubmitButton>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <CardTitle>Expense timeline</CardTitle>
              <CardDescription>
                Browse every split with quick search, receipt state, and payer details.
              </CardDescription>
            </div>
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search expenses"
                className="pl-11"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {visibleExpenses.length === 0 ? (
            <EmptyState
              icon={ReceiptText}
              title="No expenses yet"
              description="Create your first split to start tracking balances and settlement suggestions."
            />
          ) : null}

          {visibleExpenses.map((item) => (
            <div
              key={item.expense.id}
              className="glass-panel rounded-[1.4rem] sm:rounded-[1.7rem] p-3 sm:p-4"
            >
              {/* Top: description + amount */}
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <p className="truncate text-sm sm:text-base font-semibold">{item.expense.description}</p>
                  {item.optimistic ? <Badge variant="warning" className="shrink-0 text-xs">Syncing</Badge> : null}
                </div>
                <p className="shrink-0 text-sm sm:text-base font-semibold">
                  {formatCurrency(item.expense.amount, item.expense.currency_code)}
                </p>
              </div>

              {/* Meta row */}
              <div className="flex flex-wrap gap-1.5 text-xs text-muted-foreground mb-2">
                <span className="truncate max-w-[120px] sm:max-w-none">Paid by {item.paidBy.full_name ?? item.paidBy.email}</span>
                <span>•</span>
                <span>{formatCalendarDate(item.expense.expense_date)}</span>
                <span>•</span>
                <span>{item.expense.split_type}</span>
              </div>

              {/* Participants */}
              <div className="flex flex-wrap gap-1.5">
                {item.participants.map((participant) => (
                  <Badge key={participant.id} variant="neutral" className="text-xs">
                    {participant.profile.full_name ?? participant.profile.email}:{" "}
                    {formatCurrency(
                      participant.shareAmount,
                      item.expense.currency_code,
                    )}
                  </Badge>
                ))}
              </div>

              {/* Bill status */}
              <p className="mt-2 text-xs text-muted-foreground">
                {item.expense.bill_path ? "📎 Bill attached" : "No bill attached"}
              </p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
