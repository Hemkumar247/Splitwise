import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
  {
    variants: {
      size: {
        default: "h-11 px-5",
        icon: "size-11",
        lg: "h-12 px-6 text-base",
        sm: "h-9 px-4 text-xs",
      },
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-[0_16px_35px_rgba(79,140,255,0.24)] hover:-translate-y-0.5 hover:bg-[#427fe8]",
        ghost:
          "bg-transparent text-foreground hover:bg-white/8 dark:hover:bg-white/6",
        secondary:
          "glass-panel text-secondary-foreground hover:border-primary/25 hover:bg-secondary/55",
        subtle:
          "bg-white/40 text-foreground hover:bg-white/70 dark:bg-white/6 dark:hover:bg-white/10",
      },
    },
    defaultVariants: {
      size: "default",
      variant: "default",
    },
  },
);

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  };

export function Button({
  asChild = false,
  className,
  size,
  variant,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      className={cn(buttonVariants({ size, variant }), className)}
      {...props}
    />
  );
}
