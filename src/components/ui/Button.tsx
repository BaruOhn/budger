import React from "react";
import { TEXT } from "./typography";
import { cn } from "@/lib/utils";

type ButtonVariant =
  "primary" | "secondary" | "ghost" | "danger" | "dangerSolid" | "icon";

type ButtonSize = "xs" | "sm" | "md" | "lg" | "xl";

interface ButtonStyleOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}

interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, ButtonStyleOptions {}

/*
 * Najetí jen změní barvu; tlačítko se nikam neposouvá (dřívější
 * „poskok“ nahoru utíkal kurzoru u spodního okraje). Odezvou na klik
 * je jemné stlačení (`active:scale`), které tlačítko drží na místě.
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
   * Vedlejší tlačítko – jediný vzhled v aplikaci (vzor „Nahrát soubor“):
   * tenký rámeček, podklad stránky (v okně podklad pole, viz `globals.css`)
   * a barevný text. Varianta `danger` je
   * totéž tlačítko s červeným textem. Dřívější `outline` (silný šedý
   * rámeček) a obrysové `danger` (silný červený rámeček) zrušeny.
   */
  secondary: cn(
    "w-full rounded-surface",
    "border border-border",
    "bg-(--button-secondary-bg) text-primary",
    "hover:bg-surface-hover",
  ),

  ghost: cn(
    "w-full rounded-surface",
    "bg-transparent text-foreground-muted",
    "hover:bg-surface-hover hover:text-foreground",
  ),

  // Podklad jako karta v menu a pole – barva stránky byla moc tmavá.
  danger: cn(
    "w-full rounded-surface",
    "border border-border",
    "bg-surface-subtle text-danger",
    "hover:bg-danger-subtle",
  ),

  /*
   * Plné červené tlačítko pro potvrzení smazání v dialogu (MOD1b).
   * Text v barvě „inverzního“ popředí: bílý ve světlém motivu, tmavý
   * v tmavém, kde je červená světlá a bílý text by měl nízký kontrast.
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
    // Velikost před variantou: barvu textu určuje varianta.
    variant === "icon" ? iconSizes[size] : regularSizes[size],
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
