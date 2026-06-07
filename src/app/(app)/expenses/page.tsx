import { ExpenseComposer } from "@/components/expenses/expense-composer";
import { PageHeader } from "@/components/shared/page-header";
import { SettlementComposer } from "@/components/settlements/settlement-composer";
import { getExpensesData } from "@/lib/data";
import { requireProfile } from "@/lib/session";

export default async function ExpensesPage() {
  const { profile, supabase } = await requireProfile();
  const data = await getExpensesData(supabase, profile.id);
  const participants = [
    {
      avatar_url: profile.avatar_url,
      email: profile.email,
      expense_id: profile.expense_id,
      full_name: profile.full_name,
      id: profile.id,
      preferred_currency: profile.preferred_currency,
    },
    ...data.friends.map((friend) => friend.profile),
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="All expenses"
        title="Expenses"
        description="Track direct splits, browse recent bills, and settle balances across your whole network."
      />
      <ExpenseComposer
        currencyCode={profile.preferred_currency}
        currentUserId={profile.id}
        expenses={data.expenses}
        groups={data.groups}
        participants={participants}
        title="Create an expense"
      />
      <SettlementComposer
        currencyCode={profile.preferred_currency}
        participants={participants}
        settlements={data.settlements}
      />
    </div>
  );
}
