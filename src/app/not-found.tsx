import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center px-6 py-12 text-center">
      <div className="glass-panel-strong rounded-[2.4rem] px-8 py-10">
        <p className="text-xs uppercase tracking-[0.3em] text-primary">404</p>
        <h1 className="mt-4 text-4xl font-semibold tracking-[-0.06em]">
          This page drifted off the ledger
        </h1>
        <p className="mt-4 max-w-xl text-sm text-muted-foreground sm:text-base">
          The resource you tried to open does not exist, or you may not have permission to view it.
        </p>
        <div className="mt-8">
          <Button asChild>
            <Link href="/dashboard">Back to dashboard</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
