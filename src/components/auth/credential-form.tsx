"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { loginAction, signUpAction } from "@/app/actions/auth";
import { emptyActionState } from "@/lib/action-result";
import { SubmitButton } from "@/components/shared/submit-button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type CredentialFormProps = {
  mode: "login" | "signup";
};

export function CredentialForm({ mode }: CredentialFormProps) {
  const searchParams = useSearchParams();
  const [state, formAction] = useActionState(
    mode === "login" ? loginAction : signUpAction,
    emptyActionState,
  );

  const accountCreated = searchParams.get("status") === "account-created";

  return (
    <form action={formAction} className="space-y-5">
      <div className="space-y-3">
        {mode === "signup" ? (
          <div className="space-y-2">
            <Label htmlFor="fullName">Full name</Label>
            <Input
              id="fullName"
              name="fullName"
              placeholder="Aarav Mehta"
              required
            />
          </div>
        ) : null}
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            placeholder="name@example.com"
            autoComplete="email"
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            name="password"
            type="password"
            minLength={8}
            placeholder="Minimum 8 characters"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            required
          />
        </div>
      </div>

      {accountCreated && mode === "login" ? (
        <Badge variant="success" className="w-full justify-center py-2">
          Account created. If email confirmation is enabled, verify your inbox first.
        </Badge>
      ) : null}

      {state.message ? (
        <p
          className={`rounded-2xl border px-4 py-3 text-sm ${
            state.ok
              ? "border-success/20 bg-success/10 text-success"
              : "border-danger/20 bg-danger/10 text-danger"
          }`}
        >
          {state.message}
        </p>
      ) : null}

      <SubmitButton className="w-full" busyLabel={mode === "login" ? "Signing in..." : "Creating account..."}>
        {mode === "login" ? "Sign in to SplitFlow" : "Create your SplitFlow account"}
      </SubmitButton>

      <p className="text-center text-sm text-muted-foreground">
        {mode === "login" ? "New to SplitFlow?" : "Already have an account?"}{" "}
        <Link
          href={mode === "login" ? "/signup" : "/login"}
          className="font-semibold text-primary"
        >
          {mode === "login" ? "Create one" : "Sign in"}
        </Link>
      </p>
    </form>
  );
}
