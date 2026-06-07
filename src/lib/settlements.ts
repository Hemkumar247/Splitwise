import { roundCurrency } from "@/lib/utils";
import type {
  BalanceSummary,
  ExpenseItem,
  ProfileSummary,
  SettlementItem,
  SettlementSuggestion,
} from "@/types/app";

function createProfileMap(profiles: ProfileSummary[]) {
  return new Map(profiles.map((profile) => [profile.id, profile]));
}

function buildNetPositions(
  expenses: ExpenseItem[],
  settlements: SettlementItem[],
) {
  const net = new Map<string, number>();

  const apply = (profileId: string, delta: number) => {
    net.set(profileId, roundCurrency((net.get(profileId) ?? 0) + delta));
  };

  expenses.forEach(({ expense, participants }) => {
    participants.forEach((participant) => {
      if (participant.participantId === expense.paid_by) {
        return;
      }

      const remainingShare = roundCurrency(
        participant.shareAmount - participant.settledAmount,
      );

      if (remainingShare <= 0) {
        return;
      }

      apply(participant.participantId, -remainingShare);
      apply(expense.paid_by, remainingShare);
    });
  });

  settlements.forEach(({ settlement }) => {
    apply(settlement.payer_id, settlement.amount);
    apply(settlement.receiver_id, -settlement.amount);
  });

  return net;
}

export function buildSettlementSuggestions(
  profiles: ProfileSummary[],
  expenses: ExpenseItem[],
  settlements: SettlementItem[],
) {
  const profileMap = createProfileMap(profiles);
  const netPositions = buildNetPositions(expenses, settlements);

  const creditors = Array.from(netPositions.entries())
    .filter(([, amount]) => amount > 0.009)
    .map(([id, amount]) => ({ id, amount }))
    .sort((left, right) => right.amount - left.amount);

  const debtors = Array.from(netPositions.entries())
    .filter(([, amount]) => amount < -0.009)
    .map(([id, amount]) => ({ id, amount: Math.abs(amount) }))
    .sort((left, right) => right.amount - left.amount);

  const suggestions: SettlementSuggestion[] = [];
  let creditorIndex = 0;
  let debtorIndex = 0;

  while (creditorIndex < creditors.length && debtorIndex < debtors.length) {
    const creditor = creditors[creditorIndex];
    const debtor = debtors[debtorIndex];
    const amount = roundCurrency(Math.min(creditor.amount, debtor.amount));

    if (amount > 0) {
      const from = profileMap.get(debtor.id);
      const to = profileMap.get(creditor.id);

      if (from && to) {
        suggestions.push({
          amount,
          from,
          to,
        });
      }
    }

    creditor.amount = roundCurrency(creditor.amount - amount);
    debtor.amount = roundCurrency(debtor.amount - amount);

    if (creditor.amount <= 0.009) {
      creditorIndex += 1;
    }

    if (debtor.amount <= 0.009) {
      debtorIndex += 1;
    }
  }

  return suggestions;
}

export function getUserBalancesFromSuggestions(
  userId: string,
  suggestions: SettlementSuggestion[],
) {
  const balances: BalanceSummary[] = [];

  suggestions.forEach((suggestion) => {
    if (suggestion.from.id === userId) {
      balances.push({
        amount: suggestion.amount,
        counterparty: suggestion.to,
        direction: "you_owe",
      });
    }

    if (suggestion.to.id === userId) {
      balances.push({
        amount: suggestion.amount,
        counterparty: suggestion.from,
        direction: "owed_to_you",
      });
    }
  });

  return balances.sort((left, right) => right.amount - left.amount);
}
