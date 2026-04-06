import React from "react";
import { cn } from "@/lib/utils";

interface OutlineButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
}

export default function OutlineButton({
  children,
  className,
  ...props
}: OutlineButtonProps) {
  return (
    <button
      className={cn(
        "w-full rounded-[22px] border-2 border-secondary bg-transparent px-5 py-4 font-bold text-foreground/70 transition-all hover:-translate-y-0.5 hover:border-accent hover:bg-accent/5 hover:text-accent active:scale-95 disabled:pointer-events-none disabled:opacity-50",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}