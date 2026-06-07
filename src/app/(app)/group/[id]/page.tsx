import { notFound } from "next/navigation";
import { GroupInviteForm } from "@/components/groups/group-invite-form";
import { ExpenseComposer } from "@/components/expenses/expense-composer";
import { PageHeader } from "@/components/shared/page-header";
import { SettlementComposer } from "@/components/settlements/settlement-composer";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/format";
import { getFriendsData, getGroupDetailData } from "@/lib/data";
import { requireProfile } from "@/lib/session";

type GroupDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function GroupDetailPage({ params }: GroupDetailPageProps) {
  const { id } = await params;
  const { profile, supabase } = await requireProfile();
  const [friendsData, data] = await Promise.all([
    getFriendsData(supabase, profile.id),
    getGroupDetailData(supabase, profile.id, id),
  ]);

  if (!data) {
    notFound();
  }

  const groupMemberIds = new Set(data.members.map((member) => member.profile.id));
  const addableFriends = friendsData.accepted
    .filter((friend) => !groupMemberIds.has(friend.profile.id))
    .map((friend) => friend.profile);

  const participants = data.members.map((member) => member.profile);

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Group workspace"
        title={data.group.name}
        description={data.group.description || "Group balances, members, bills, and settlements all live here."}
        actions={<GroupInviteForm groupId={data.group.id} addableFriends={addableFriends} />}
      />

      <div className="grid gap-6 lg:grid-cols-[0.96fr_1.04fr]">
        <Card>
          <CardHeader>
            <CardTitle>Members</CardTitle>
            <CardDescription>Everyone currently active in this group.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 sm:space-y-3">
            {data.members.map((member) => (
              <div
                key={member.membershipId}
                className="glass-panel flex items-center justify-between gap-2 rounded-[1.3rem] sm:rounded-[1.6rem] p-3 sm:p-4"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">
                    {member.profile.full_name ?? member.profile.email}
                  </p>
                  <p className="truncate font-mono text-xs text-muted-foreground">
                    {member.profile.expense_id}
                  </p>
                </div>
                <Badge variant={member.role === "owner" ? "accent" : "neutral"} className="shrink-0 text-xs">
                  {member.role}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Settlement suggestions</CardTitle>
            <CardDescription>
              Suggested payments after netting every group expense and recorded settlement.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 sm:space-y-3">
            {data.suggestions.length === 0 ? (
              <p className="rounded-[1.4rem] border border-dashed border-border/70 px-4 py-6 text-xs sm:text-sm text-muted-foreground">
                This group is currently settled up.
              </p>
            ) : null}
            {data.suggestions.map((suggestion) => (
              <div
                key={`${suggestion.from.id}-${suggestion.to.id}`}
                className="glass-panel rounded-[1.3rem] sm:rounded-[1.6rem] p-3 sm:p-4"
              >
                <p className="text-sm font-semibold">
                  <span className="text-danger">{suggestion.from.full_name ?? suggestion.from.email}</span>
                  {" should pay "}
                  <span className="text-success">{suggestion.to.full_name ?? suggestion.to.email}</span>
                </p>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  {formatCurrency(suggestion.amount, profile.preferred_currency)}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <ExpenseComposer
        currencyCode={profile.preferred_currency}
        currentUserId={profile.id}
        defaultGroupId={data.group.id}
        expenses={data.expenses}
        participants={participants}
        title="Add a group expense"
      />

      <SettlementComposer
        currencyCode={profile.preferred_currency}
        defaultGroupId={data.group.id}
        participants={participants}
        settlements={data.settlements}
      />
    </div>
  );
}
