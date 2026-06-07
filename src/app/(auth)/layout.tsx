import { ArrowUpRight, ShieldCheck, Sparkles, WalletCards } from "lucide-react";
import { redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { getCurrentSession } from "@/lib/session";

export default async function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { session } = await getCurrentSession();

  if (session) {
    redirect("/dashboard");
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-7xl items-center px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid w-full gap-8 lg:grid-cols-[1.05fr_0.95fr]">
        <Card className="bg-mesh hidden min-h-[760px] overflow-hidden lg:flex lg:flex-col lg:justify-between">
          <div className="space-y-6">
            <Badge variant="accent">Premium expense splitting</Badge>
            <div className="space-y-4">
              <h1 className="max-w-xl text-balance text-5xl font-semibold tracking-[-0.06em]">
                Group expenses that feel crisp, clear, and instant.
              </h1>
              <p className="max-w-lg text-base leading-7 text-muted-foreground">
                SplitFlow replaces phone-number workflows with secure Expense IDs,
                glassmorphism surfaces, and a Supabase-backed ledger built for
                real groups.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-[1.8rem] border border-border/70 bg-white/40 p-5 dark:bg-white/6">
              <Sparkles className="mb-4 size-5 text-primary" />
              <p className="text-sm font-semibold">Unique Expense IDs</p>
              <p className="mt-2 text-sm text-muted-foreground">
                Invite friends without sharing a phone number.
              </p>
            </div>
            <div className="rounded-[1.8rem] border border-border/70 bg-white/40 p-5 dark:bg-white/6">
              <WalletCards className="mb-4 size-5 text-success" />
              <p className="text-sm font-semibold">Flexible split types</p>
              <p className="mt-2 text-sm text-muted-foreground">
                Equal, percentage, and exact amount splits.
              </p>
            </div>
            <div className="rounded-[1.8rem] border border-border/70 bg-white/40 p-5 dark:bg-white/6">
              <ShieldCheck className="mb-4 size-5 text-warning" />
              <p className="text-sm font-semibold">RLS-first security</p>
              <p className="mt-2 text-sm text-muted-foreground">
                Auth, data, and bills stay locked behind Supabase policies.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-[1.8rem] border border-border/70 bg-white/45 p-5 dark:bg-white/6">
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-primary">
                Faster settlements
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                Clean suggestions show who should pay whom after every expense.
              </p>
            </div>
            <ArrowUpRight className="size-5 text-primary" />
          </div>
        </Card>
        {children}
      </div>
    </div>
  );
}
