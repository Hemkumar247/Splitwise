import type { LucideIcon } from "lucide-react";
import { MotionFade } from "@/components/shared/motion-fade";
import { Card } from "@/components/ui/card";

type MetricCardProps = {
  hint: string;
  icon: LucideIcon;
  label: string;
  tone: "primary" | "success" | "warning" | "danger";
  value: string;
};

const toneClasses: Record<MetricCardProps["tone"], string> = {
  danger: "bg-danger/10 text-danger",
  primary: "bg-primary/10 text-primary",
  success: "bg-success/10 text-success",
  warning: "bg-warning/10 text-warning",
};

export function MetricCard({
  hint,
  icon: Icon,
  label,
  tone,
  value,
}: MetricCardProps) {
  return (
    <MotionFade>
      <Card className="panel-hover h-full !p-4 sm:!p-6">
        {/* Icon row */}
        <div
          className={`mb-3 flex size-9 sm:size-11 items-center justify-center rounded-2xl ${toneClasses[tone]}`}
        >
          <Icon className="size-4 sm:size-5" />
        </div>

        {/* Label */}
        <p className="mb-1 text-xs font-medium text-muted-foreground sm:text-sm leading-snug">
          {label}
        </p>

        {/* Value — truncate if long */}
        <p className="mb-3 truncate text-xl font-semibold tracking-tight sm:text-3xl sm:tracking-[-0.05em]">
          {value}
        </p>

        {/* Hint */}
        <p className="text-xs text-muted-foreground sm:text-sm leading-relaxed">{hint}</p>
      </Card>
    </MotionFade>
  );
}
