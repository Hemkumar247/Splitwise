"use client";

import { useEffect, useState } from "react";
import { CredentialForm } from "@/components/auth/credential-form";

type CredentialFormShellProps = {
  mode: "login" | "signup";
};

export function CredentialFormShell({ mode }: CredentialFormShellProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div className="h-[19rem]" aria-hidden="true" />;
  }

  return <CredentialForm mode={mode} />;
}
