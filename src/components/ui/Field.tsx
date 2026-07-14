export function Field({
  label,
  children,
  htmlFor,
}: {
  label: string;
  children: React.ReactNode;
  htmlFor?: string;
}) {
  return (
    <div className="space-y-2">
      <label
        htmlFor={htmlFor}
        className="text-sm font-extrabold text-foreground-muted"
      >
        {label}
      </label>

      <div
        className={`
          relative flex min-h-16 w-full items-center
          rounded-3xl
          border border-border
          bg-surface-subtle
          px-4
          transition-[background-color,border-color,box-shadow]
          focus-within:border-primary
          focus-within:bg-surface
          focus-within:ring-4
          focus-within:ring-focus-ring/20
        `}
      >
        {children}
      </div>
    </div>
  );
}