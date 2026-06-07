import { CredentialFormShell } from "@/components/auth/credential-form-shell";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export default function SignupPage() {
  return (
    <Card className="glass-panel-strong mx-auto w-full max-w-xl rounded-[2.4rem] px-6 py-8 sm:px-8">
      <div className="mb-8 space-y-4">
        <Badge variant="accent">Create your account</Badge>
        <div className="space-y-2">
          <h2 className="text-3xl font-semibold tracking-[-0.05em]">
            Start splitting expenses with secure Expense IDs
          </h2>
          <p className="text-sm text-muted-foreground sm:text-base">
            Your personal ID is generated automatically after signup, so you can add friends and groups without phone numbers.
          </p>
        </div>
      </div>
      <CredentialFormShell mode="signup" />
    </Card>
  );
}
