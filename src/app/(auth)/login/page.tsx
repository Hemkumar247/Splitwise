import { CredentialFormShell } from "@/components/auth/credential-form-shell";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export default function LoginPage() {
  return (
    <Card className="glass-panel-strong mx-auto w-full max-w-xl rounded-[2.4rem] px-6 py-8 sm:px-8">
      <div className="mb-8 space-y-4">
        <Badge variant="neutral">Welcome back</Badge>
        <div className="space-y-2">
          <h2 className="text-3xl font-semibold tracking-[-0.05em]">
            Sign in to your SplitFlow workspace
          </h2>
          <p className="text-sm text-muted-foreground sm:text-base">
            Keep balances current, upload bills, and manage group expenses from one place.
          </p>
        </div>
      </div>
      <CredentialFormShell mode="login" />
    </Card>
  );
}
