import { cn } from "@/lib/utils";

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

export default function Card({ children, className }: CardProps) {
  return (
    <section className={cn("rounded-3xl bg-surface p-6", className)}>
      {children}
    </section>
  );
}
