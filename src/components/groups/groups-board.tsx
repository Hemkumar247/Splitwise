"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createGroupAction } from "@/app/actions/groups";
import { SubmitButton } from "@/components/shared/submit-button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { GroupSummary } from "@/types/app";
import Link from "next/link";

type GroupsBoardProps = {
  groups: GroupSummary[];
};

export function GroupsBoard({ groups }: GroupsBoardProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();

  async function handleCreateGroup(formData: FormData) {
    startTransition(async () => {
      const result = await createGroupAction(formData);

      if (!result.ok) {
        toast.error(result.message);
        return;
      }

      toast.success(result.message);
      router.push(`/group/${result.data?.groupId}`);
      router.refresh();
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[0.88fr_1.12fr]">
      <Card className="h-fit">
        <CardHeader>
          <CardTitle>Create a group</CardTitle>
          <CardDescription>
            Trips, households, side projects, or any recurring shared spend.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={handleCreateGroup} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" placeholder="Goa getaway" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                name="description"
                placeholder="Shared apartment bills, monthly groceries, rent, and internet."
              />
            </div>
            <SubmitButton className="w-full" busyLabel="Creating group...">
              Launch group
            </SubmitButton>
          </form>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {groups.length === 0 ? (
          <Card className="md:col-span-2">
            <CardContent className="pt-6 text-sm text-muted-foreground">
              No groups yet. Create one to start inviting members and splitting group expenses.
            </CardContent>
          </Card>
        ) : null}

        {groups.map(({ group, memberCount, members }) => (
          <Link
            key={group.id}
            href={`/group/${group.id}`}
            className="glass-panel panel-hover rounded-[1.4rem] sm:rounded-[1.8rem] p-4 sm:p-5 block"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <p className="flex-1 min-w-0 truncate text-sm sm:text-base font-semibold">{group.name}</p>
                <Badge variant="neutral" className="shrink-0 text-xs">{memberCount} members</Badge>
              </div>
              <p className="line-clamp-2 text-xs sm:text-sm text-muted-foreground">
                {group.description || "No description provided yet."}
              </p>
              <div className="flex flex-wrap gap-2">
                {members.slice(0, 5).map((member) => (
                  <Badge key={member.membershipId} variant="accent" className="text-xs">
                    {member.profile.full_name ?? member.profile.email}
                  </Badge>
                ))}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
