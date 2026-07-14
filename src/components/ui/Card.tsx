import { cn } from "@/lib/utils";

interface CardProps {
  children: React.ReactNode;
  className?: string;
  decorative?: boolean;
}

export default function Card({
  children,
  className,
  decorative = true,
}: CardProps) {
  return (
    <section
      className={cn(
        "group relative overflow-hidden",
        "rounded-3xl",
        "bg-surface p-5",
        "transition-colors duration-300",
        className,
      )}
    >
      {decorative && (
        <div
          className={cn(
            "pointer-events-none absolute right-0 top-0",
            "h-24 w-24",
            "translate-x-1/3 -translate-y-1/3",
            "rounded-full bg-primary-subtle",
            "transition-transform duration-700",
            "group-hover:scale-150",
          )}
        />
      )}

      <div className="relative z-10">
        {children}
      </div>
    </section>
  );
}