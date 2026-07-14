// src/features/categories/category-icon-registry.ts

import {
  AddCircle,
  Bag,
  Banknote,
  BillCross,
  BillList,
  Buildings2,
  CardReceive,
  CartLarge2,
  ChefHat,
  ClapperboardPlay,
  Compass,
  Dumbbell,
  HandMoney,
  HandStars,
  HeartPulse,
  House,
  MoneyBag,
  Pills,
  Repeat,
  Routing,
  ShieldCheck,
  TickerStar,
} from "@solar-icons/react";

import type {
  CategoryIconId,
} from "./category-icon-preset";

/*
 * Všechny Solar ikony mají stejný komponentový typ.
 * Použití typeof Banknote se vyhne ručnímu napodobování
 * interního ForwardRef typu balíčku.
 */
type SolarCategoryIconComponent =
  typeof Banknote;

export const CATEGORY_ICON_COMPONENTS = {
  salary: Banknote,
  business: Buildings2,
  investments: TickerStar,
  gift: HandStars,
  donation: HandMoney,
  coins: MoneyBag,
  refund: CardReceive,
  subscriptions: Repeat,

  housing: House,
  utilities: BillList,
  insurance: ShieldCheck,

  groceries: CartLarge2,
  dining: ChefHat,

  transport: Routing,
  travel: Compass,

  healthcare: HeartPulse,
  sport: Dumbbell,
  drugstore: Pills,
  entertainment: ClapperboardPlay,
  clothing: Bag,

  "other-income": AddCircle,
  "other-expense": BillCross,
} as const satisfies Record<
  CategoryIconId,
  SolarCategoryIconComponent
>;

export function getCategoryIconComponent(
  icon: CategoryIconId,
): SolarCategoryIconComponent {
  return CATEGORY_ICON_COMPONENTS[icon];
}