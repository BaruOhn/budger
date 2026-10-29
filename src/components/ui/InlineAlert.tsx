import type {
  HTMLAttributes,
  ReactNode,
} from "react";
import {
  CircleAlert,
  CircleCheck,
  Info,
  TriangleAlert,
} from "lucide-react";

import { cn } from "@/lib/utils";

export type InlineAlertTone =
  | "info"
  | "success"
  | "warning"
  | "danger";

interface InlineAlertProps
  extends Omit<
    HTMLAttributes<HTMLDivElement>,
    "title"
  > {
  tone?: InlineAlertTone;
  title?: ReactNode;
  children: ReactNode;
}

const toneStyles: Record<
  InlineAlertTone,
  string
> = {
  info: "border-info/30 bg-info-subtle text-info",
  success:
    "border-success/30 bg-success-subtle text-success",
  warning:
    "border-warning/30 bg-warning-subtle text-warning",
  danger:
    "border-danger/30 bg-danger-subtle text-danger",
};

const toneIcons = {
  info: Info,
  success: CircleCheck,
  warning: TriangleAlert,
  danger: CircleAlert,
} satisfies Record<
  InlineAlertTone,
  typeof Info
>;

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
    role ??
    (tone === "danger" ||
    tone === "warning"
      ? "alert"
      : "status");

  return (
    <div
      {...props}
      role={resolvedRole}
      aria-atomic="true"
      className={cn(
        "flex items-start gap-3",
        "rounded-2xl border",
        "px-4 py-3",
        "text-sm",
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
        {title && (
          <p className="font-black">
            {title}
          </p>
        )}

        <div
          className={cn(
            "font-semibold leading-relaxed",
            title && "mt-0.5",
          )}
        >
          {children}
        </div>
      </div>
    </div>
  );
}