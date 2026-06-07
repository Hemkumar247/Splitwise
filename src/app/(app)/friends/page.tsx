import { FriendsBoard } from "@/components/friends/friends-board";
import { PageHeader } from "@/components/shared/page-header";
import { getFriendsData } from "@/lib/data";
import { requireProfile } from "@/lib/session";

export default async function FriendsPage() {
  const { profile, supabase } = await requireProfile();
  const friends = await getFriendsData(supabase, profile.id);

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="People"
        title="Friends network"
        description="Manage accepted friends, incoming requests, and outgoing invites using secure Expense IDs."
      />
      <FriendsBoard
        accepted={friends.accepted}
        incoming={friends.incoming}
        outgoing={friends.outgoing}
      />
    </div>
  );
}
