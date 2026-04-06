"use client";

import { useState, useEffect } from "react";

// --- Pomocné sub-komponenty ---

const ColorCard = ({ name, variable, bgClass, textColor }: {
  name: string; variable: string; bgClass: string; textColor: string;
}) => (
  <div className="flex flex-col gap-3 group">
    <div className={`${bgClass} h-36 w-full rounded-4xl border border-secondary/40 flex items-center justify-center shadow-sm relative overflow-hidden transition-transform group-hover:scale-[1.02]`}>
      <span className={`font-bold text-lg tracking-tight ${textColor}`}>Abc</span>
      <div className={`absolute bottom-3 right-4 text-[10px] font-mono opacity-40 ${textColor}`}>
        {variable}
      </div>
    </div>
    <div className="px-2">
      <p className="font-bold text-sm">{name}</p>
    </div>
  </div>
);

const TextStyle = ({ label, className, desc }: { label: string, className: string, desc: string }) => (
  <div className="py-6 border-b border-secondary/30 last:border-0 flex flex-col md:flex-row md:items-baseline gap-2 md:gap-8">
    <span className="text-[10px] font-mono opacity-40 uppercase tracking-widest min-w-30">{label}</span>
    <div className="flex-1">
      <p className={className}>Finanční svoboda začíná zde</p>
      <p className="text-xs opacity-50 mt-1">{desc}</p>
    </div>
  </div>
);

// --- Hlavní stránka ---

export default function StyleGuide() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    if (isDark) document.documentElement.classList.add("dark");
    else document.documentElement.classList.remove("dark");
  }, [isDark]);

  const mainText = isDark ? "text-[#FAF9F5]" : "text-[#1A1F2B]";

  return (
    <div className="min-h-screen p-6 md:p-12 max-w-7xl mx-auto transition-colors duration-500">

      {/* 01. HEADER */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-end mb-20 gap-4">
        <div>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-accent rounded-xl rotate-12" />
            <span className="font-bold tracking-tighter text-xl">Budger.</span>
          </div>
          <h1 className="text-6xl font-extrabold tracking-tighter">Správa financí</h1>
          <p className="text-secondary-foreground opacity-60 mt-2 text-lg italic">
            S podporou finanční gramotnosti
          </p>
        </div>
        <button
          onClick={() => setIsDark(!isDark)}
          className="px-10 py-4 bg-accent text-white font-bold rounded-3xl shadow-2xl shadow-accent/30 hover:scale-105 active:scale-95 transition-all"
        >
          {isDark ? "🌙 Přepnout na Light" : "☀️ Přepnout na Dark"}
        </button>
      </header>

      <div className="grid grid-cols-1 gap-24">

        {/* 02. COLOR PALETTE */}
        <section>
          <div className="flex items-baseline gap-4 mb-10">
            <h2 className="text-3xl font-bold tracking-tight">Barvy</h2>
            <div className="h-px flex-1 bg-secondary/50" />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-8">
            <ColorCard name="Background" variable="--background" bgClass="bg-background" textColor={mainText} />
            <ColorCard name="Primary (Cards)" variable="--primary" bgClass="bg-background/80" textColor={mainText} />
            <ColorCard name="Secondary (Lines)" variable="--secondary" bgClass="bg-secondary" textColor={mainText} />
            <ColorCard name="Accent (Action)" variable="--accent" bgClass="bg-accent" textColor="text-white" />
            <ColorCard name="Text (Base)" variable="--text" bgClass="bg-foreground" textColor={isDark ? "text-primary" : "text-background"} />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-8 mt-8">
            <ColorCard name="Success (Profit)" variable="--success" bgClass="bg-success" textColor="text-white" />
            <ColorCard name="Error (Expense)" variable="--error" bgClass="bg-error" textColor="text-white" />
          </div>
        </section>

        {/* 03. TYPOGRAPHY */}
        <section>
          <div className="flex items-baseline gap-4 mb-10">
            <h2 className="text-3xl font-bold tracking-tight">Typografie</h2>
            <div className="h-px flex-1 bg-secondary/50" />
          </div>
          <div className="bg-primary/30 p-8 md:p-12 rounded-[48px] border border-secondary/30">
            <TextStyle label="Heading 1" className="text-5xl font-extrabold tracking-tighter" desc="Nunito Bold (tracking-tighter) - pro hlavní sumy a tituly" />
            <TextStyle label="Heading 2" className="text-2xl font-bold tracking-tight" desc="Nunito Bold - názvy sekcí a widgetů" />
            <TextStyle label="Body Large" className="text-lg opacity-90" desc="Nunito Regular - důležité sdělení nebo úvodní texty" />
            <TextStyle label="Body Base" className="text-base opacity-75" desc="Nunito Regular - standardní texty, transakce, popisy" />
            <TextStyle label="Caption / UI" className="text-xs font-bold uppercase tracking-widest opacity-50" desc="Nunito Bold - labely, metadata, malé popisky" />
          </div>
        </section>

        {/* 04. INTERACTIVE ELEMENTS */}
        <section>
          <div className="flex items-baseline gap-4 mb-10">
            <h2 className="text-3xl font-bold tracking-tight">Tlačítka</h2>
            <div className="h-px flex-1 bg-secondary/50" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">

            {/* PRIMARY - Plná fialová */}
            <div className="flex flex-col gap-2">
              <span className="text-[10px] font-mono opacity-40 uppercase tracking-widest px-2">Primary</span>
              <button className="w-full py-4 bg-accent text-white font-bold rounded-[22px] 
                       shadow-lg shadow-accent/25 hover:shadow-accent/40 
                       hover:-translate-y-0.5 active:scale-95 transition-all cursor-pointer">
                Potvrdit platbu
              </button>
            </div>

            {/* SECONDARY - Jemně fialový nádech (Vynikne na béžovém pozadí) */}
            <div className="flex flex-col gap-2">
              <span className="text-[10px] font-mono opacity-40 uppercase tracking-widest px-2">Secondary</span>
              <button className="w-full py-4 bg-accent/10 text-accent font-bold rounded-[22px] 
                       border border-accent/20 hover:bg-accent/20 
                       hover:-translate-y-0.5 active:scale-95 transition-all cursor-pointer">
                Upravit limit
              </button>
            </div>

            {/* OUTLINE - Pouze okraj */}
            <div className="flex flex-col gap-2">
              <span className="text-[10px] font-mono opacity-40 uppercase tracking-widest px-2">Outline</span>
              <button className="w-full py-4 bg-transparent border-2 border-secondary text-foreground/70 font-bold rounded-[22px] 
                       hover:border-accent hover:text-accent hover:bg-accent/5 
                       hover:-translate-y-0.5 active:scale-95 transition-all cursor-pointer">
                Exportovat CSV
              </button>
            </div>

            {/* GHOST - Čistě textové */}
            <div className="flex flex-col gap-2">
              <span className="text-[10px] font-mono opacity-40 uppercase tracking-widest px-2">Ghost</span>
              <button className="w-full py-4 bg-transparent text-foreground/50 font-bold rounded-[22px] 
                       hover:bg-secondary/40 hover:text-foreground
                       active:scale-95 transition-all cursor-pointer">
                Zrušit akci
              </button>
            </div>
          </div>
        </section>

        {/* 04. INTERACTIVE & COMPONENTS */}
        <section className="grid lg:grid-cols-3 gap-16">
          <div>
            <h2 className="text-2xl font-bold mb-8">Ukázka Dashboardu</h2>
            <div className="bg-primary p-8 rounded-[40px] border border-secondary/50 shadow-sm relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-32 h-32 bg-accent/5 rounded-full -mr-16 -mt-16 transition-transform group-hover:scale-150 duration-700" />

              <p className="text-xs font-bold uppercase opacity-40 tracking-widest mb-1">Měsíční úspory</p>
              <h3 className="text-4xl font-bold tracking-tighter mb-6">12 450,00 Kč</h3>

              <div className="space-y-4">
                <div className="h-3 w-full bg-secondary rounded-full overflow-hidden">
                  <div className="h-full bg-success w-[70%] rounded-full" />
                </div>
                <div className="flex justify-between text-sm">
                  <span className="opacity-60">Splněno 70% cíle</span>
                  <span className="font-bold text-success">+ 2 400 Kč</span>
                </div>
              </div>
            </div>
          </div>

          <div>
            <h2 className="text-2xl font-bold mb-8">Ukázka Dashboardu</h2>
            <div className="bg-primary p-8 rounded-[40px] border border-secondary/50 shadow-sm relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-32 h-32 bg-accent/5 rounded-full -mr-16 -mt-16 transition-transform group-hover:scale-150 duration-700" />

              <p className="text-xs font-bold uppercase opacity-40 tracking-widest mb-1">Měsíční úspory</p>
              <h3 className="text-4xl font-bold tracking-tighter mb-6">12 450,00 Kč</h3>

              <div className="space-y-4">
                <div className="h-3 w-full bg-secondary rounded-full overflow-hidden">
                  <div className="h-full bg-error w-[70%] rounded-full" />
                </div>
                <div className="flex justify-between text-sm">
                  <span className="opacity-60">Splněno 70% cíle</span>
                  <span className="font-bold text-error">+ 2 400 Kč</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      <footer className="mt-32 pt-12 border-t border-secondary/30 text-center opacity-30 text-sm">
        &copy; 2026 SoftBudget UI System • Built with Next.js, Tailwind v4 & Nunito
      </footer>
    </div>
  );
}