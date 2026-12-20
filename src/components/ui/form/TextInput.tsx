"use client";

import type { InputHTMLAttributes, Ref } from "react";

import { cn } from "@/lib/utils";

import {
  FIELD_SURFACE_CLASS_NAME,
  useFieldControlProps,
} from "./field-control";

/**
 * Jednořádkové pole (text, e-mail, heslo, datum). Prvek je sám celou
 * šedou plochou, kliknutí kamkoli do ní funguje nativně (MOD1f).
 */
export default function TextInput({
  className,
  ref,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { ref?: Ref<HTMLInputElement> }) {
  const fieldProps = useFieldControlProps(props);

  return (
    <input
      ref={ref}
      {...props}
      {...fieldProps}
      className={cn(FIELD_SURFACE_CLASS_NAME, className)}
    />
  );
}
