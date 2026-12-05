import React from "react";
import { cn } from "@/lib/utils";

type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger"
  | "dangerSolid"
  | "icon";

type ButtonSize = "sm" | "md" | "lg";

interface ButtonStyleOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}

interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, ButtonStyleOptions {}

const dangerStyles =
  "border-2 border-danger bg-transparent text-danger hover:bg-danger-subtle";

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

  danger: cn("w-full rounded-3xl", dangerStyles),

  /*
   * Plné červené tlačítko pro potvrzení smazání v dialogu (MOD1b).
   * Text v barvě „inverzního“ popředí: bílý ve světlém motivu, tmavý
   * v tmavém, kde je červená světlá a bílý text by měl nízký kontrast.
   */
  dangerSolid: cn(
    "w-full rounded-3xl",
    "bg-danger text-foreground-inverse",
    "shadow-lg",
    "hover:-translate-y-0.5 hover:bg-danger/90 hover:shadow-xl",
  ),

  icon: cn(
    "shrink-0 rounded-full",
    "bg-transparent text-foreground-muted",
    "hover:bg-surface-hover hover:text-primary",
  ),
};

const regularSizes: Record<ButtonSize, string> = {
  sm: "h-10 px-4 text-sm",
  md: "h-12 px-5 text-sm",
  lg: "h-14 px-6 text-base",
};

const iconSizes: Record<ButtonSize, string> = {
  sm: "size-8",
  md: "size-10",
  lg: "size-12",
};

/**
 * Vrátí třídy tlačítka pro jiný prvek než `<button>`, typicky odkaz,
 * který má vypadat jako tlačítko:
 *
 *   <Link href="/" className={buttonClasses({ variant: "ghost" })}>
 *
 * Odkaz zůstane v HTML odkazem (`<a>`), takže ho jde otevřít v nové
 * záložce a čtečky obrazovky ho ohlásí správně.
 */
export function buttonClasses({
  variant = "primary",
  size = "md",
  className,
}: ButtonStyleOptions = {}): string {
  return cn(
    baseStyles,
    variants[variant],
    variant === "icon" ? iconSizes[size] : regularSizes[size],
    className,
  );
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={buttonClasses({ variant, size, className })}
      {...props}
    />
  ),
);

Button.displayName = "Button";
