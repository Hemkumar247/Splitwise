import { AppShell } from "@/components/layout/app-shell";
import { requireProfile } from "@/lib/session";

export default async function ProtectedLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { profile } = await requireProfile();

  return <AppShell profile={profile}>{children}</AppShell>;
}
