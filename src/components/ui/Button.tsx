import React from "react";
import { Slot } from "@radix-ui/react-slot"; 
import { cn } from "@/shared/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "error" | "icon";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: ButtonVariant;
    size?: "sm" | "md" | "lg";
    asChild?: boolean; 
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
    ({ className, variant = "primary", size = "md", asChild = false, ...props }, ref) => {
        // Rozhodneme se, zda vykreslíme Radix Slot nebo klasický button
        const Comp = asChild ? Slot : "button";

        const baseStyles = "inline-flex items-center justify-center font-bold transition-all active:scale-95 disabled:pointer-events-none disabled:opacity-50";

        const variants = {
            primary: "bg-accent text-accent-foreground shadow-lg shadow-accent/25 hover:-translate-y-0.5 hover:shadow-accent/40 rounded-[22px] px-5 py-4 w-full",
            secondary: "border border-accent/20 bg-accent/10 text-accent hover:-translate-y-0.5 hover:bg-accent/20 rounded-[22px] px-5 py-4 w-full",
            outline: "border-2 border-border bg-transparent text-foreground-muted hover:-translate-y-0.5 hover:border-accent hover:bg-accent/5 hover:text-accent rounded-[22px] px-5 py-4 w-full",
            ghost: "bg-transparent text-foreground-muted hover:bg-surface-hover hover:text-foreground rounded-[22px] px-5 py-4 w-full",
            error: "border-2 border-error text-error hover:bg-error/5 rounded-2xl py-3.5 w-full",
            icon: "rounded-full text-foreground-muted hover:bg-surface-hover hover:text-accent h-11 w-11",
        };

        return (
            <Comp
                ref={ref}
                className={cn(baseStyles, variants[variant], className)}
                {...props} // Teď už props neobsahují asChild, protože jsme ho vytáhli výše
            />
        );
    }
);

Button.displayName = "Button";