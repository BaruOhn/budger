import React from "react";
import { cn } from "@/lib/utils";

export default function Card({
  children,
  className,
  decorative = true,
}: {
  children: React.ReactNode;
  className?: string;
  decorative?: boolean;
}) {
  return (
    <section
      className={cn(
        "group relative overflow-hidden rounded-xl p-5 shadow-sm",
        "transition-transform duration-300",
        className
      )}
    >
      {decorative && (
        <div className="pointer-events-none absolute right-0 top-0 h-28 w-28 translate-x-1/3 -translate-y-1/3 rounded-full bg-accent/8 transition-transform duration-700 group-hover:scale-125" />
      )}

      <div className="relative z-10 h-full">{children}</div>
    </section>
  );
}