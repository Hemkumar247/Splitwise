import { ProfileForm } from "@/components/profile/profile-form";
import { PageHeader } from "@/components/shared/page-header";
import { requireProfile } from "@/lib/session";

export default async function ProfilePage() {
  const { profile } = await requireProfile();

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Identity"
        title="Profile"
        description="Manage the identity your friends and groups see when they invite you into a split."
      />
      <ProfileForm profile={profile} />
    </div>
  );
}
