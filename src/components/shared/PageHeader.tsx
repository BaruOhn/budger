import React from "react";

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
    <section className="px-5 py-5 md:px-7 md:py-7">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-center">
        <div className="min-w-0">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-foreground/45">
            {label}
          </p>

          <h1 className="mt-2 text-3xl font-black tracking-tight text-foreground md:text-4xl">
            {title}
          </h1>

          {children && <div className="mt-8">{children}</div>}
        </div>

        {rightContent && (
          <div className="mx-auto flex w-full max-w-70 flex-col items-center">
            {rightContent}
          </div>
        )}
      </div>
    </section>
  );
}