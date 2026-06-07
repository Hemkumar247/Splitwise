"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { updateSettingsAction } from "@/app/actions/settings";
import { SubmitButton } from "@/components/shared/submit-button";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { currencyOptions, themeOptions } from "@/lib/constants";
import type { ProfileRow } from "@/types/app";

type SettingsFormProps = {
  profile: ProfileRow;
};

export function SettingsForm({ profile }: SettingsFormProps) {
  const router = useRouter();
  const { setTheme } = useTheme();
  const [, startTransition] = useTransition();

  async function handleAction(formData: FormData) {
    const nextTheme = String(formData.get("themePreference") ?? "system");

    startTransition(async () => {
      const result = await updateSettingsAction(formData);

      if (!result.ok) {
        toast.error(result.message);
        return;
      }

      setTheme(nextTheme);
      toast.success(result.message);
      router.refresh();
    });
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[0.92fr_1.08fr]">
      <Card className="h-fit">
        <CardHeader>
          <CardTitle>Theme control</CardTitle>
          <CardDescription>
            Toggle instantly here or save your preferred theme for every session.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="glass-panel flex items-center justify-between rounded-[1.8rem] p-5">
            <div>
              <Badge variant="neutral">Quick switch</Badge>
              <p className="mt-3 text-sm text-muted-foreground">
                Use the quick toggle to preview light and dark mode right away.
              </p>
            </div>
            <ThemeToggle />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Preferences</CardTitle>
          <CardDescription>
            Set your default currency and choose how SplitFlow should handle theme mode.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={handleAction} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="preferredCurrency">Default currency</Label>
              <select
                id="preferredCurrency"
                name="preferredCurrency"
                defaultValue={profile.preferred_currency}
                className="flex h-11 w-full rounded-2xl border border-border/80 bg-white/55 px-4 text-sm outline-none dark:bg-white/6"
              >
                {currencyOptions.map((currency) => (
                  <option key={currency.value} value={currency.value}>
                    {currency.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="themePreference">Theme preference</Label>
              <select
                id="themePreference"
                name="themePreference"
                defaultValue={profile.theme_preference}
                className="flex h-11 w-full rounded-2xl border border-border/80 bg-white/55 px-4 text-sm outline-none dark:bg-white/6"
              >
                {themeOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <SubmitButton className="w-full" busyLabel="Saving settings...">
              Save preferences
            </SubmitButton>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
