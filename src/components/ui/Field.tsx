export function Field({ label, children, htmlFor }: { label: string; children: React.ReactNode; htmlFor?: string }) {
  return (
    <div className="space-y-2">
      <label htmlFor={htmlFor} className="text-sm font-extrabold text-foreground-muted">
        {label}
      </label>
      <div className="relative flex min-h-16 w-full items-center rounded-sm bg-primary px-4 shadow-[inset_0_0_0_1px_rgba(26,31,43,0.1)] dark:shadow-[inset_0_0_0_1px_rgba(252,250,245,0.1)]">
        {children}
      </div>
    </div>
  );
}