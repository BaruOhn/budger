/*
 * Odsazení obsahu stránky zprava. Obsah má odsazení jen zleva
 * (layout peněženky), aby seznamy a karty sahaly až k pravému okraji
 * obrazovky (zaoblené jen vlevo, `rounded-bleed` v `globals.css`). Pravé odsazení
 * stejné jako levé dostane jen to, co k okraji sahat nemá: hlavička
 * stránky s tlačítky a dlaždice Přehledu.
 */
export const PAGE_GUTTER_RIGHT = "pr-4 md:pr-6 lg:pr-8";
