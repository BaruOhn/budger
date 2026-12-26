"use client";

import Field from "@/components/ui/Field";
import TextInput from "@/components/ui/form/TextInput";
import { MAX_NAME_LENGTH } from "@/lib/record-name";

/**
 * Vykreslí povinné pole názvu záznamu (rozpočet, kategorie, štítek, cíl,
 * pravidelná platba, peněženka) s počítadlem znaků. Chybu z `recordNameError`
 * ukáže pod polem místo počítadla.
 *
 * @param id podle něj formulář pole zaměří, když název chybí.
 * @param autoFocus Zaměří pole po otevření okna.
 */
export default function NameField({
  id,
  label,
  value,
  onChange,
  error,
  placeholder,
  disabled = false,
  autoFocus = false,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
  placeholder: string;
  disabled?: boolean;
  autoFocus?: boolean;
}) {
  return (
    <Field
      label={label}
      htmlFor={id}
      required
      error={error}
      description={`${value.length}/${MAX_NAME_LENGTH} znaků`}
    >
      <TextInput
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        maxLength={MAX_NAME_LENGTH}
        data-autofocus={autoFocus || undefined}
        required
        placeholder={placeholder}
      />
    </Field>
  );
}
