import { Button } from "@/components/ui/Button";
import { ArrowRight } from "lucide-react";

export default function HeroCopy({
  onRegister,
  onLogin,
}: {
  onRegister: () => void;
  onLogin: () => void;
}) {
  return (
    <section className="budger-hero-enter relative z-20 flex flex-col justify-center">
      <h1 className="max-w-3xl text-[clamp(2.9rem,6vw,6.5rem)] font-black leading-[0.96] tracking-[-0.055em] text-foreground">
        Řeš peníze chytře,
        <span className="text-primary"> ne pořád.</span>
      </h1>

      <p className="mt-7 max-w-xl text-base font-semibold leading-relaxed text-foreground-muted md:text-lg">
        Měj transakce, rozpočty, spoření i pravidelné platby na jednom místě.
        Budger ti ukáže souvislosti, pomůže naplánovat další krok a poradí, když
        si nebudeš vědět rady.
      </p>

      <div className="mt-8 grid w-full gap-3 sm:w-fit sm:grid-cols-2">
        <Button
          type="button"
          variant="primary"
          size="lg"
          onClick={onRegister}
          className="group h-16 min-w-48 px-8 text-lg"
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
          className="h-16 min-w-48 px-8 text-lg"
        >
          Již mám účet
        </Button>
      </div>
    </section>
  );
}
