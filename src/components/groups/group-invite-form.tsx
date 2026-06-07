"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { inviteGroupMemberAction } from "@/app/actions/groups";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ProfileSummary } from "@/types/app";

type GroupInviteFormProps = {
  groupId: string;
  addableFriends: ProfileSummary[];
};

export function GroupInviteForm({ groupId, addableFriends }: GroupInviteFormProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [expenseId, setExpenseId] = useState("");

  async function handleInvite(formData: FormData) {
    formData.set("groupId", groupId);
    formData.set("expenseId", expenseId);

    startTransition(async () => {
      const result = await inviteGroupMemberAction(formData);

      if (!result.ok) {
        toast.error(result.message);
        return;
      }

      toast.success(result.message);
      setExpenseId("");
      router.refresh();
    });
  }

  return (
    <form action={handleInvite} className="space-y-4">
      {addableFriends.length > 0 ? (
        <div className="space-y-2">
          <Label htmlFor="friendSelect">Select from friends</Label>
          <select
            id="friendSelect"
            value={expenseId}
            onChange={(event) => setExpenseId(event.target.value)}
            className="flex h-11 w-full rounded-2xl border border-border/80 bg-white/55 px-4 text-sm outline-none dark:bg-white/6"
          >
            <option value="">-- Choose a friend --</option>
            {addableFriends.map((friend) => (
              <option key={friend.id} value={friend.expense_id}>
                {friend.full_name ?? friend.email} ({friend.expense_id})
              </option>
            ))}
          </select>
        </div>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="expenseId">Invite by Expense ID</Label>
        <Input
          id="expenseId"
          name="expenseId"
          placeholder="EXP_83FK29"
          value={expenseId}
          onChange={(event) => setExpenseId(event.target.value.toUpperCase())}
          required
        />
      </div>
      <SubmitButton className="w-full" busyLabel="Inviting...">
        Invite member
      </SubmitButton>
    </form>
  );
}
