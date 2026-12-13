/*
 * Odsazení obsahu stránky zprava. Obsah má odsazení jen zleva
 * (layout peněženky), aby seznamy a karty sahaly až k pravému okraji
 * obrazovky (zaoblené jen vlevo, `rounded-l-3xl`; na velkém monitoru,
 * kde obsah dosáhne maxima 1280 px, i vpravo – `@[90rem]/main:rounded-r-3xl`,
 * viz `AppShell`). Pravé odsazení
 * stejné jako levé dostane jen to, co k okraji sahat nemá: hlavička
 * stránky s tlačítky a dlaždice Přehledu.
 */
export const PAGE_GUTTER_RIGHT = "pr-4 md:pr-6 lg:pr-8";
