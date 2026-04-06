import React from "react";
import { cn } from "@/lib/utils";

interface IconButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  size?: "sm" | "md";
}

export default function IconButton({
  children,
  className,
  size = "md",
  ...props
}: IconButtonProps) {
  return (
    <button
      type="button"
      className={cn(
        "relative flex items-center justify-center rounded-full text-foreground/70 transition-colors hover:bg-surface hover:text-accent",
        size === "sm" ? "h-10 w-10" : "h-11 w-11",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}