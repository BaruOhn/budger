/*
 * Průvodci finanční gramotností (NEW-7, rozhodnutí 30): dva krátké
 * carousely oken – jak sestavit rozpočet a jak spořit. Otevírá je
 * žárovka v hlavičce stránky Rozpočty a Spoření.
 *
 * Fakta jsou z webu ČNB Peníze na útěku, texty jsou vlastní
 * parafráze (ne citace). Příklady s částkami jsou vlastní ilustrace
 * a v textu jsou tak označené („Příklad:“). Pravidla, která zdroj
 * neuvádí (50/30/20, „nejdřív zaplať sobě“), se nepoužívají.
 */

import { CNB_BUDGET, CNB_SAVING, type TipSource } from "./sources";

export interface GuideSlide {
  id: string;
  title: string;

  // Krátké odstavce okna (2–3 věty celkem).
  paragraphs: readonly string[];

  // Obrázek Budgera k tématu okna.
  image: { src: string; alt: string };

  // Odkud fakta okna pocházejí (nezobrazuje se, viz sources.ts).
  source: TipSource;
}

export interface Guide {
  id: "budget" | "savings";

  // Nadpis okna a popisek žárovky.
  title: string;
  slides: readonly GuideSlide[];
}

/*
 * Obrázky Budgera k oknům jsou v `public/images/guides` a jmenují se
 * podle průvodce a pořadí okna s podtržítkem jako ostatní obrázky
 * (`budget_1.png` … `budget_6.png`, `savings_1.png` … `savings_6.png`).
 */
const guideImage = (guide: Guide["id"], slideNumber: number) =>
  `/images/guides/${guide}_${slideNumber}.png`;

export const BUDGET_GUIDE: Guide = {
  id: "budget",
  title: "Jak sestavit rozpočet",
  slides: [
    {
      id: "budget-why",
      title: "Proč mít rozpočet",
      paragraphs: [
        "Spořit jde jen tehdy, když jsou příjmy vyšší než výdaje. Rozpočet ukáže, kam tvoje peníze odcházejí a kde se dá ušetřit.",
        "Na začátek ti stačí pár minut, tužka a papír – nebo tahle aplikace.",
      ],
      image: {
        src: guideImage("budget", 1),
        alt: "Budger u stolu s tužkou a papírem",
      },
      source: CNB_BUDGET,
    },
    {
      id: "budget-five-groups",
      title: "Rozděl výdaje do pěti skupin",
      paragraphs: [
        "Pravidelné výdaje (nájem, energie, internet), proměnlivé výdaje (jídlo, benzín, restaurace), peníze na známé věci (dovolená, dárky), peníze na nečekané věci (rozbitá pračka) a rezerva.",
        "Každá skupina potřebuje svou částku – i ty, které se platí jen občas.",
      ],
      image: {
        src: guideImage("budget", 2),
        alt: "Budger třídí mince do pěti krabiček",
      },
      source: CNB_BUDGET,
    },
    {
      id: "budget-every-crown",
      title: "Každá koruna má svůj úkol",
      paragraphs: [
        "Rozděl celý příjem do skupin dřív, než ho začneš utrácet. Peníze bez úkolu se snadno rozkutálejí.",
        "V Budgeru tomu odpovídají limity kategorií v rozpočtu.",
      ],
      image: {
        src: guideImage("budget", 3),
        alt: "Budger dává mincím jmenovky",
      },
      source: CNB_BUDGET,
    },
    {
      id: "budget-big-payments",
      title: "Velké platby rozpočítej dopředu",
      paragraphs: [
        "Roční a nepravidelné platby rozděl na měsíční částky a odkládej si na ně průběžně. Až přijdou, nezaskočí tě.",
        "Příklad: pojištění za 6 000 Kč ročně znamená odkládat 500 Kč měsíčně.",
      ],
      image: {
        src: guideImage("budget", 4),
        alt: "Budger s kalendářem a kasičkou",
      },
      source: CNB_BUDGET,
    },
    {
      id: "budget-adjust",
      title: "Rozpočet se může měnit",
      paragraphs: [
        "Když v jedné kategorii přečerpáš, nevadí. Další měsíc přesuň peníze z jiné kategorie a rozpočet uprav podle skutečnosti.",
        "U nákupu pod vlivem chvíle počkej dva dny. Podle studie, kterou ČNB uvádí, by lidé až 60 % takových nákupů přehodnotili.",
      ],
      image: {
        src: guideImage("budget", 5),
        alt: "Budger s nákupní taškou a přesýpacími hodinami",
      },
      source: CNB_BUDGET,
    },
    {
      id: "budget-last-month",
      title: "Žij z peněz minulého měsíce",
      paragraphs: [
        "Vytvoř si polštář ve výši jednoho platu. Výdaje pak platíš z peněz, které už máš, a peníze ti nedojdou před splatností plateb.",
      ],
      image: {
        src: guideImage("budget", 6),
        alt: "Budger spí na polštáři z bankovek",
      },
      source: CNB_BUDGET,
    },
  ],
};

export const SAVINGS_GUIDE: Guide = {
  id: "savings",
  title: "Jak spořit",
  slides: [
    {
      id: "savings-budget-first",
      title: "Nejdřív rozpočet, pak spoření",
      paragraphs: [
        "Spoří se z toho, co zbude. Když nezbývá nic, podrobný rozpočet ukáže, kde peníze utíkají.",
        "Začni spořit, jakmile to jde – ztráta práce nebo narození dítěte můžou finance změnit velmi rychle.",
      ],
      image: {
        src: guideImage("savings", 1),
        alt: "Budger hází první minci do prázdné kasičky",
      },
      source: CNB_SAVING,
    },
    {
      id: "savings-reserve",
      title: "Rezerva: jeden, nebo šest platů?",
      paragraphs: [
        "Na běžné nečekané výdaje se hodí rezerva ve výši jednoho platu.",
        "Celkové úspory by měly odpovídat alespoň šesti platům, třeba pro případ ztráty zaměstnání.",
      ],
      image: {
        src: guideImage("savings", 2),
        alt: "Budger drží jednu menší a jednu větší obálku",
      },
      source: CNB_BUDGET,
    },
    {
      id: "savings-horizon",
      title: "Kam s penězi podle toho, kdy je budeš potřebovat",
      paragraphs: [
        "Krátkodobou rezervu drž na spořicím účtu. Na větší výdaje, jako je oprava auta nebo nová lednička, se hodí termínovaný vklad nebo investice na delší dobu.",
        "Na důchod můžeš spořit třeba v doplňkovém penzijním spoření.",
      ],
      image: {
        src: guideImage("savings", 3),
        alt: "Budger u tří kasiček od nejmenší po největší",
      },
      source: CNB_SAVING,
    },
    {
      id: "savings-vs-investing",
      title: "Spoření, nebo investování?",
      paragraphs: [
        "Spoření v bance je bez rizika, že o peníze přijdeš. Investování riziko ztráty nese, ale může vynést víc.",
        "U obou platí, že inflace může hodnotu peněz časem snížit.",
      ],
      image: {
        src: guideImage("savings", 4),
        alt: "Budger u vah, na jedné misce kasička, na druhé rostoucí graf",
      },
      source: CNB_SAVING,
    },
    {
      id: "savings-deposit-insurance",
      title: "Vklady v bance jsou pojištěné",
      paragraphs: [
        "Garanční systém finančního trhu kryje vklady u bank, stavebních spořitelen a družstevních záložen v Česku až do 100 000 EUR.",
        "Nevztahuje se ale na doplňkové penzijní spoření, životní pojištění ani cenné papíry.",
      ],
      image: {
        src: guideImage("savings", 5),
        alt: "Budger ukládá svazek bankovek do trezoru",
      },
      source: CNB_SAVING,
    },
    {
      id: "savings-crisis",
      title: "Když přijde krize",
      paragraphs: [
        "Nejdřív sáhni do krátkodobé rezervy a omez výdaje na nutné minimum. Pak termínované vklady nebo investice, rezervu na důchod až úplně nakonec.",
        "Pozor na produkty, u kterých tě předčasné zrušení stojí peníze.",
      ],
      image: {
        src: guideImage("savings", 6),
        alt: "Budger pod bouřkovým mrakem bere mince z horního šuplíku, spodní šuplík je zamčený",
      },
      source: CNB_SAVING,
    },
  ],
};

export const GUIDES: readonly Guide[] = [BUDGET_GUIDE, SAVINGS_GUIDE];
