"use client";

import type { InputHTMLAttributes, Ref } from "react";

import { cn } from "@/lib/utils";

import {
  FIELD_SURFACE_CLASS_NAME,
  useFieldControlProps,
} from "./field-control";

/**
 * Vykreslí jednořádkové pole. Prvek je sám celou šedou plochou, aby kliknutí
 * kamkoli do ní fungovalo bez JavaScriptu.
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
