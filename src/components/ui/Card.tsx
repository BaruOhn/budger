import { cn } from "@/shared/lib/utils";

export default function Card({
  children,
  className,
  decorative = true,
}: {
  children: React.ReactNode;
  className?: string;
  decorative?: boolean;
}) {
  return (
    <section
      className={cn(
        "group relative overflow-hidden rounded-xl bg-surface p-5 transition-all duration-300",
        className
      )}
    >
      {decorative && (
        <div className="pointer-events-none absolute right-0 top-0 h-24 w-24 translate-x-1/3 -translate-y-1/3 rounded-full bg-accent/5 transition-transform duration-700 group-hover:scale-150" />
      )}
      <div className="relative z-10">{children}</div>
    </section>
  );
}