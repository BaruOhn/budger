import type { HTMLAttributes, ReactNode } from "react";
import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";

import { cn } from "@/lib/utils";
import { TEXT } from "@/components/ui/typography";

export type InlineAlertTone = "info" | "success" | "warning" | "danger";

interface InlineAlertProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "title"
> {
  tone?: InlineAlertTone;
  title?: ReactNode;
  children: ReactNode;
}

// Bez rámečku – plochy v aplikaci se odlišují podkladem, ne obrysem.
const toneStyles: Record<InlineAlertTone, string> = {
  info: "bg-info-subtle text-info",
  success: "bg-success-subtle text-success",
  warning: "bg-warning-subtle text-warning",
  danger: "bg-danger-subtle text-danger",
};

const toneIcons = {
  info: Info,
  success: CircleCheck,
  warning: TriangleAlert,
  danger: CircleAlert,
} satisfies Record<InlineAlertTone, typeof Info>;

export default function InlineAlert({
  tone = "info",
  title,
  children,
  className,
  role,
  ...props
}: InlineAlertProps) {
  const Icon = toneIcons[tone];

  const resolvedRole =
    role ?? (tone === "danger" || tone === "warning" ? "alert" : "status");

  return (
    <div
      {...props}
      role={resolvedRole}
      aria-atomic="true"
      className={cn(
        "flex items-start gap-3",
        "rounded-inner",
        "px-4 py-3",
        TEXT.text,
        toneStyles[tone],
        className,
      )}
    >
      <Icon
        size={18}
        strokeWidth={2.5}
        aria-hidden="true"
        className="mt-0.5 shrink-0"
      />

      <div className="min-w-0">
        {title && <p className="font-black">{title}</p>}

        <div className={cn("leading-relaxed", title && "mt-0.5")}>
          {children}
        </div>
      </div>
    </div>
  );
}
