"use client";

import { Loader2 } from "lucide-react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";

type SubmitButtonProps = React.ComponentProps<typeof Button> & {
  busyLabel?: string;
};

export function SubmitButton({
  busyLabel = "Saving...",
  children,
  ...props
}: SubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <Button {...props} disabled={pending || props.disabled}>
      {pending ? <Loader2 className="size-4 animate-spin" /> : null}
      {pending ? busyLabel : children}
    </Button>
  );
}
