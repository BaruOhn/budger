import React from "react";
import { LogOut } from "lucide-react";
import { cn } from "@/lib/utils";

interface LogoutButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children?: React.ReactNode;
}

export default function LogoutButton({
  children = "Odhlásit se",
  className,
  ...props
}: LogoutButtonProps) {
  return (
    <button
      type="button"
      className={cn(
        "w-full rounded-2xl border-2 border-error py-3.5 font-bold text-error transition-all duration-200 hover:bg-error/5 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-50",
        className
      )}
      {...props}
    >
      <span className="flex items-center justify-center gap-2.5">
        <LogOut size={18} />
        {children}
      </span>
    </button>
  );
}