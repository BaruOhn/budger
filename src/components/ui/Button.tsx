import React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cn } from "@/lib/utils";

export type ButtonVariant =
    | "primary"
    | "secondary"
    | "outline"
    | "ghost"
    | "danger"
    | "icon";

interface ButtonProps
    extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: ButtonVariant;
    size?: "sm" | "md" | "lg";
    asChild?: boolean;
}

const dangerStyles =
    "border-2 border-danger bg-transparent text-danger hover:bg-danger-subtle";

export const Button = React.forwardRef<
    HTMLButtonElement,
    ButtonProps
>(
    (
        {
            className,
            variant = "primary",
            size = "md",
            asChild = false,
            ...props
        },
        ref,
    ) => {
        const Comp = asChild ? Slot : "button";

        const baseStyles = cn(
            "inline-flex items-center justify-center font-bold",
            "transition-[transform,background-color,border-color,color,box-shadow]",
            "duration-200",
            "active:scale-[0.98]",
            "disabled:pointer-events-none disabled:opacity-50",
            "focus-visible:outline-none",
            "focus-visible:ring-4 focus-visible:ring-focus-ring/20",
        );

        const variants: Record<ButtonVariant, string> = {
            primary: cn(
                "w-full rounded-3xl",
                "bg-primary text-primary-foreground",
                "shadow-lg",
                "hover:-translate-y-0.5 hover:bg-primary-hover hover:shadow-xl",
            ),

            secondary: cn(
                "w-full rounded-3xl",
                "border border-border",
                "bg-background text-primary",
                "hover:-translate-y-0.5 hover:bg-surface-hover",
            ),

            outline: cn(
                "w-full rounded-3xl",
                "border-2 border-border-strong bg-transparent",
                "text-foreground",
                "hover:-translate-y-0.5",
                "hover:border-primary hover:bg-primary-subtle hover:text-primary",
            ),

            ghost: cn(
                "w-full rounded-3xl",
                "bg-transparent text-foreground-muted",
                "hover:bg-surface-hover hover:text-foreground",
            ),

            danger: cn(
                "w-full rounded-3xl",
                dangerStyles,
            ),

            icon: cn(
                "shrink-0 rounded-full",
                "bg-transparent text-foreground-muted",
                "hover:bg-surface-hover hover:text-primary",
            ),
        };

        const regularSizes = {
            sm: "h-10 px-4 text-sm",
            md: "h-12 px-5 text-sm",
            lg: "h-14 px-6 text-base",
        };

        const iconSizes = {
            sm: "size-8",
            md: "size-10",
            lg: "size-12",
        };

        return (
            <Comp
                ref={ref}
                className={cn(
                    baseStyles,
                    variants[variant],
                    variant === "icon"
                        ? iconSizes[size]
                        : regularSizes[size],
                    className,
                )}
                {...props}
            />
        );
    },
);

Button.displayName = "Button";