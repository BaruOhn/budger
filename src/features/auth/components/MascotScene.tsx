import { PiggyBank, Sparkles, Target, TrendingDown } from "lucide-react";
import Image from "next/image";


export default function MascotScene() {
  return (
    <div className="budger-scene-enter relative flex size-full items-center justify-center">
      {/* Background blob */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[68%] w-[72%] -translate-x-1/2 -translate-y-1/2 rotate-[-4deg] rounded-[45%_55%_48%_52%/55%_44%_56%_45%] bg-secondary-subtle"
      />

      {/* Spending statistic */}
      <div className="budger-float-slow absolute left-[1%] top-[12%] z-20 flex items-center gap-2 rounded-full bg-success-subtle px-4 py-2.5 text-success shadow-md">
        <TrendingDown size={16} />

        <span className="text-xs font-black">
          Výdaje −12 %
        </span>
      </div>

      {/* Savings goal */}
      <div className="budger-float-slow absolute right-[1%] top-[8%] z-20 w-50 rotate-3 rounded-3xl bg-surface p-4 shadow-lg">
        <div className="flex items-center gap-2">
          <div className="flex size-9 items-center justify-center rounded-3xl bg-accent-subtle text-accent">
            <Target size={17} />
          </div>

          <div>
            <p className="text-xs font-black text-foreground">
              Nový notebook
            </p>

            <p className="text-[10px] font-bold text-foreground-muted">
              Spořicí cíl
            </p>
          </div>
        </div>

        <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-active">
          <div className="h-full w-[72%] rounded-full bg-success" />
        </div>

        <p className="mt-2 text-right text-xs font-black text-success">
          72 %
        </p>
      </div>

      {/* Budget */}
      <div className="budger-float absolute bottom-[12%] left-[1%] z-20 w-52 -rotate-2 rounded-3xl bg-surface p-4 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-3xl bg-primary-subtle text-primary">
            <PiggyBank size={19} />
          </div>

          <div>
            <p className="text-xs font-black text-foreground-muted">
              Rozpočet
            </p>

            <p className="mt-0.5 text-base font-black text-foreground">
              8 400 Kč zbývá
            </p>
          </div>
        </div>
      </div>

      {/* Budger speech bubble */}
      <div className="budger-float-reverse absolute bottom-[2%] right-[0%] z-30 max-w-68 rounded-3xl bg-primary p-4 text-primary-foreground shadow-xl">
        <div
          aria-hidden="true"
          className="absolute -bottom-2 left-10 size-5 rotate-45 bg-primary"
        />

        <div className="relative z-10 flex gap-3">
          <Sparkles
            size={18}
            className="mt-0.5 shrink-0 text-accent"
          />

          <div>
            <p className="text-xs font-black uppercase tracking-wider text-primary-foreground/70">
              Mám malý postřeh
            </p>

            <p className="mt-1 text-sm font-bold leading-snug">
              Tento měsíc dáváš za jídlo o něco víc. Mrkneme na to?
            </p>
          </div>
        </div>
      </div>

      {/* Mascot */}
      <div className="budger-mascot relative z-10 w-[58%] max-w-100">
        <Image
          src="/images/budger_welcome.png"
          alt="Budger, finanční průvodce"
          width={1200}
          height={1200}
          priority
          className="size-full object-contain drop-shadow-2xl"
        />
      </div>
    </div>
  );
}