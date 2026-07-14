import React from "react";
import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  title: string;
  action?: React.ReactNode;
  className?: string;
}

export default function SectionHeading({
  title,
  action,
  className,
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        "mb-4 flex items-center justify-between gap-4",
        className,
      )}
    >
      <h2 className="text-lg font-black tracking-tight text-foreground md:text-xl">
        {title}
      </h2>

      {action && (
        <div className="shrink-0">
          {action}
        </div>
      )}
    </div>
  );
}