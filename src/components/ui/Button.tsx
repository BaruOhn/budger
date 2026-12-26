import React from "react";

import { cn } from "@/lib/utils";

import { TEXT } from "./typography";

type ButtonVariant =
  | "primary"
  | "secondary"
  | "ghost"
  | "danger"
  | "dangerSolid"
  | "icon"
  | "iconSubtle";

type ButtonSize = "xs" | "sm" | "md" | "lg" | "xl";

interface ButtonStyleOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}

interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, ButtonStyleOptions {}

/*
 * Najetí mění jen barvu: posun tlačítka nahoru by u spodního okraje
 * utíkal kurzoru. Odezvou na klik je jemné stlačení na místě.
 */
const baseStyles = cn(
  "inline-flex items-center justify-center",
  "transition-[transform,background-color,border-color,color,box-shadow]",
  "duration-200",
  "active:scale-[0.98]",
  "disabled:pointer-events-none disabled:opacity-50",
  "focus-visible:outline-none",
  "focus-visible:ring-4 focus-visible:ring-focus-ring/20",
);

const variants: Record<ButtonVariant, string> = {
  primary: cn(
    "w-full rounded-surface",
    "bg-primary text-primary-foreground",
    "shadow-floating",
    "hover:bg-primary-hover",
  ),

  /*
   * Vedlejší tlačítko a Smazat jsou průhledné s rámečkem, aby ladily
   * s podkladem, na kterém leží: hlavičkou, kartou i oknem.
   */
  secondary: cn(
    "w-full rounded-surface",
    "border border-border",
    "bg-transparent text-primary",
    "hover:bg-surface-hover",
  ),

  ghost: cn(
    "w-full rounded-surface",
    "bg-transparent text-foreground-muted",
    "hover:bg-surface-hover hover:text-foreground",
  ),

  danger: cn(
    "w-full rounded-surface",
    "border border-border",
    "bg-transparent text-danger",
    "hover:bg-danger-subtle",
  ),

  /*
   * Potvrzení smazání. Text v inverzní barvě, protože v tmavém motivu je
   * červená světlá a bílý text by na ní měl nízký kontrast.
   */
  dangerSolid: cn(
    "w-full rounded-surface",
    "bg-danger text-foreground-inverse",
    "shadow-floating",
    "hover:bg-danger/90",
  ),

  icon: cn(
    "shrink-0 rounded-full",
    "bg-transparent text-foreground-muted",
    "hover:bg-surface-hover hover:text-primary",
  ),

  // Kulaté tlačítko se šedým podkladem: Zpět, Menu, křížek a akce v hlavičce okna.
  iconSubtle: cn(
    "shrink-0 rounded-full",
    "bg-surface-subtle text-foreground-muted",
    "hover:bg-primary-subtle hover:text-primary",
  ),
};

// `xs` je drobné tlačítko v liště, `xl` hlavní tlačítko okna.
const regularSizes: Record<ButtonSize, string> = {
  xs: cn(TEXT.caption, "h-8 px-3 font-bold"),
  sm: cn(TEXT.strong, "h-10 px-4"),
  md: cn(TEXT.strong, "h-12 px-5"),
  lg: cn(TEXT.item, "h-14 px-6"),
  xl: cn(TEXT.item, "h-16 px-6"),
};

const iconSizes: Record<ButtonSize, string> = {
  xs: "size-8",
  sm: "size-8",
  md: "size-10",
  lg: "size-12",
  xl: "size-12",
};

/**
 * Vrátí třídy tlačítka pro odkaz, který má vypadat jako tlačítko.
 *
 * Odkaz necháváme odkazem (`<a>`), aby šel otevřít v nové záložce
 * a čtečka ho ohlásila správně.
 */
export function buttonClasses({
  variant = "primary",
  size = "md",
  className,
}: ButtonStyleOptions = {}): string {
  return cn(
    baseStyles,
    // Velikost před variantou, aby barvu textu určila varianta.
    variant === "icon" || variant === "iconSubtle"
      ? iconSizes[size]
      : regularSizes[size],
    variants[variant],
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
