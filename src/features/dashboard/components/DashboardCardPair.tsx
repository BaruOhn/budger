import type { ReactNode } from "react";

/**
 * Vykreslí dvě stejně vysoké karty vedle sebe, v jednom sloupci mozaiky
 * pod sebou.
 *
 * Mozaika nechává každé kartě vlastní výšku. Dvojici proto dáváme do jedné
 * široké položky a výšku srovná vnořená mřížka podle vyšší karty.
 */
export default function DashboardCardPair({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="grid grid-cols-1 gap-6 @[49.5rem]/dashboard:grid-cols-2">
      {children}
    </div>
  );
}
