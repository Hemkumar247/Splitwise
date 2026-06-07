import { SettingsForm } from "@/components/profile/settings-form";
import { PageHeader } from "@/components/shared/page-header";
import { requireProfile } from "@/lib/session";

export default async function SettingsPage() {
  const { profile } = await requireProfile();

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Preferences"
        title="Settings"
        description="Choose your default currency, control theme behavior, and make SplitFlow feel personal."
      />
      <SettingsForm profile={profile} />
    </div>
  );
}
