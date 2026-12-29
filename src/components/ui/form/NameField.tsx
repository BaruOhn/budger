"use client";

import Field from "@/components/ui/Field";
import TextInput from "@/components/ui/form/TextInput";
import { MAX_NAME_LENGTH } from "@/lib/record-name";

/**
 * Vykreslí povinné pole názvu záznamu (rozpočet, kategorie, štítek, cíl,
 * pravidelná platba, peněženka) s počítadlem znaků. Chybu z `recordNameError`
 * ukáže pod polem místo počítadla.
 *
 * @param autoFocus Zaměří pole po otevření okna.
 */
export default function NameField({
  label,
  value,
  onChange,
  error,
  placeholder,
  autoFocus = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
  placeholder: string;
  autoFocus?: boolean;
}) {
  return (
    <Field
      label={label}
      required
      error={error}
      description={`${value.length}/${MAX_NAME_LENGTH} znaků`}
    >
      <TextInput
        value={value}
        onChange={(event) => onChange(event.target.value)}
        maxLength={MAX_NAME_LENGTH}
        data-autofocus={autoFocus || undefined}
        required
        placeholder={placeholder}
      />
    </Field>
  );
}
