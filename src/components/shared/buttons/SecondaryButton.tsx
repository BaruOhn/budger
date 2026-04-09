import React from "react";
import { cn } from "@/lib/utils";

interface SecondaryButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
}

export default function SecondaryButton({
  children,
  className,
  ...props
}: SecondaryButtonProps) {
  return (
    <button
      className={cn(
        "w-full rounded-[22px] border border-accent/20 bg-accent/10 px-5 py-4 font-bold text-accent transition-all hover:-translate-y-0.5 hover:bg-accent/20 active:scale-95 disabled:pointer-events-none disabled:opacity-50",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}