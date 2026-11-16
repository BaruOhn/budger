import Image from "next/image";

/**
 * Maskot se září v pozadí – pravý sloupec hero sekce.
 * Na mobilu je menší a zobrazuje se nad textem (order-first).
 */
export default function MascotScene() {
  return (
    <div
      className="
        budger-scene-enter
        relative order-first mx-auto
        w-[min(12rem,22svh)]
        lg:order-none lg:w-[min(28rem,56svh)]
      "
    >
      {/* Záře za maskotem */}
      <div
        aria-hidden="true"
        className="absolute -inset-10 rounded-full bg-primary-subtle blur-3xl"
      />

      <div className="relative flex aspect-square items-center justify-center">
        <div className="budger-mascot w-full">
          <Image
            src="/images/budger_welcome.png"
            alt="Budger, finanční průvodce"
            width={1254}
            height={1254}
            priority
            sizes="(min-width: 1024px) 28rem, 12rem"
            className="size-full object-contain"
          />
        </div>
      </div>
    </div>
  );
}
