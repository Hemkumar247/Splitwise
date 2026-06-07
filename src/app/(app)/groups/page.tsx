import { GroupsBoard } from "@/components/groups/groups-board";
import { PageHeader } from "@/components/shared/page-header";
import { getGroupsData } from "@/lib/data";
import { requireProfile } from "@/lib/session";

export default async function GroupsPage() {
  const { profile, supabase } = await requireProfile();
  const groups = await getGroupsData(supabase, profile.id);

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Shared spaces"
        title="Groups"
        description="Create new groups, open active ones, and keep every shared expense contained to the right crew."
      />
      <GroupsBoard groups={groups} />
    </div>
  );
}
