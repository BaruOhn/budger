import Image from "next/image";

// Ve sbaleném sidebaru se ukazuje jen logo bez názvu.
export default function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="relative flex size-12 shrink-0 items-center justify-center md:size-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-[82%] w-[92%] -translate-x-1/2 -translate-y-1/2 rotate-[-7deg] rounded-[45%_55%_48%_52%/55%_44%_56%_45%] bg-secondary-subtle"
        />
        <Image
          src="/images/budger_logo.png"
          alt="Budger logo"
          width={80}
          height={80}
          priority
          className="relative z-10 h-auto w-8 object-contain md:w-12"
        />
      </div>

      {!compact && (
        <span className="text-xl font-black tracking-tighter text-foreground md:text-2xl">
          Budger
          <span className="text-primary">.</span>
        </span>
      )}
    </div>
  );
}
