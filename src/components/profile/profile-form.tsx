"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { updateProfileAction } from "@/app/actions/profile";
import { CopyButton } from "@/components/shared/copy-button";
import { SubmitButton } from "@/components/shared/submit-button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ProfileRow } from "@/types/app";

type ProfileFormProps = {
  profile: ProfileRow;
};

export function ProfileForm({ profile }: ProfileFormProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();

  async function handleAction(formData: FormData) {
    startTransition(async () => {
      const result = await updateProfileAction(formData);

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
          <CardTitle>Your Expense ID</CardTitle>
          <CardDescription>
            Share this ID with friends or teammates so they can add you without a phone number.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="glass-panel rounded-[1.8rem] p-5">
            <Badge variant="accent">Ready to share</Badge>
            <p className="mt-4 font-mono text-3xl font-semibold tracking-[0.08em]">
              {profile.expense_id}
            </p>
            <p className="mt-3 text-sm text-muted-foreground">
              Generated automatically at signup and guaranteed to be unique.
            </p>
            <div className="mt-4">
              <CopyButton value={profile.expense_id} />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Profile details</CardTitle>
          <CardDescription>Keep your shared identity clear for friends and groups.</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={handleAction} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="fullName">Full name</Label>
              <Input
                id="fullName"
                name="fullName"
                defaultValue={profile.full_name ?? ""}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="avatarUrl">Avatar URL</Label>
              <Input
                id="avatarUrl"
                name="avatarUrl"
                defaultValue={profile.avatar_url ?? ""}
                placeholder="https://..."
              />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input value={profile.email} disabled />
            </div>
            <SubmitButton className="w-full" busyLabel="Updating profile...">
              Save profile
            </SubmitButton>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
