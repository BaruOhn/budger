/*
 * Obsah stránky odsazujeme jen zleva, aby seznamy a karty sahaly až
 * k pravému okraji. Pravé odsazení dostane jen to, co k okraji sahat
 * nemá (hlavička s tlačítky, dlaždice Přehledu).
 */
export const PAGE_GUTTER_RIGHT = "pr-4 md:pr-6 lg:pr-8";

/*
 * Text mimo kartu (nadpis oddílu, popis, datum nad seznamem) začíná
 * u okraje karet, jen o 8 px dál. Kvůli zaobleným rohům by přesně na okraji
 * vypadal, že karty zleva přesahuje.
 */
export const CARD_EDGE_INDENT = "pl-2";
