"use client";

import type { Ref, TextareaHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

import {
  FIELD_SURFACE_CLASS_NAME,
  useFieldControlProps,
} from "./field-control";

/** Vykreslí víceřádkové pole se vzhledem ostatních polí. */
export default function TextArea({
  className,
  ref,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & {
  ref?: Ref<HTMLTextAreaElement>;
}) {
  const fieldProps = useFieldControlProps(props);

  return (
    <textarea
      ref={ref}
      {...props}
      {...fieldProps}
      className={cn(FIELD_SURFACE_CLASS_NAME, "resize-none py-4", className)}
    />
  );
}
