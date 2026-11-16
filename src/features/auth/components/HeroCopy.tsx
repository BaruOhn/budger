import { Button } from "@/components/ui/Button";
import { ArrowRight } from "lucide-react";

/**
 * Levý sloupec hero sekce: nadpis, popis a tlačítka.
 *
 * Svislé mezery používají jednotku svh (výška obrazovky), aby se
 * celá sekce vešla na jednu obrazovku i na nižších displejích.
 */
export default function HeroCopy({
  onRegister,
  onLogin,
}: {
  onRegister: () => void;
  onLogin: () => void;
}) {
  return (
    <section className="budger-hero-enter flex flex-col">
      <h1 className="max-w-[12ch] text-balance text-[clamp(2.75rem,min(4.5vw+1.75rem,10svh),5.5rem)] font-black leading-[0.98] tracking-[-0.055em] text-foreground">
        Řeš peníze chytře, <span className="text-primary">ne pořád.</span>
      </h1>

      <p className="mt-[clamp(1.25rem,3.5svh,2rem)] max-w-xl text-base font-semibold leading-relaxed text-foreground-muted md:text-lg">
        Měj transakce, rozpočty, spoření i pravidelné platby na jednom místě.
        Budger ti ukáže souvislosti, pomůže naplánovat další krok a poradí, když
        si nebudeš vědět rady.
      </p>

      <div className="mt-[clamp(1.5rem,4.5svh,2.5rem)] flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant="primary"
          size="lg"
          onClick={onRegister}
          className="group h-12 w-auto flex-1 px-5 sm:h-14 sm:flex-none sm:px-7"
        >
          Jdeme na to
          <ArrowRight
            size={19}
            className="ml-2 transition-transform duration-200 group-hover:translate-x-1"
          />
        </Button>

        <Button
          type="button"
          variant="secondary"
          size="lg"
          onClick={onLogin}
          className="h-12 w-auto flex-1 px-5 sm:h-14 sm:flex-none sm:px-7"
        >
          Již mám účet
        </Button>
      </div>
    </section>
  );
}
