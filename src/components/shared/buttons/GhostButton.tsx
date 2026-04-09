import React from "react";
import { cn } from "@/lib/utils";

interface GhostButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
}

export default function GhostButton({
  children,
  className,
  ...props
}: GhostButtonProps) {
  return (
    <button
      className={cn(
        "w-full rounded-[22px] bg-transparent px-5 py-4 font-bold text-foreground/50 transition-all hover:bg-secondary/40 hover:text-foreground active:scale-95 disabled:pointer-events-none disabled:opacity-50",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}