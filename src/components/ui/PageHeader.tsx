export default function PageHeader({
  label,
  title,
  rightContent,
  children,
}: {
  label: string;
  title: string;
  rightContent?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <header className="px-0 py-6 md:px-2 md:py-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-widest text-foreground-muted">
            {label}
          </p>
          <h1 className="text-3xl font-black tracking-tight text-foreground md:text-4xl">
            {title}
          </h1>
        </div>
        {rightContent && <div className="flex shrink-0 items-center">{rightContent}</div>}
      </div>
      {children && <div className="mt-6">{children}</div>}
    </header>
  );
}