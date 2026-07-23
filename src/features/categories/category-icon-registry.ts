import {
  AddCircle,
  AdhesivePlaster,
  Bag,
  Banknote,
  Bath,
  Bed,
  Bicycling,
  Bill,
  BillCross,
  BillList,
  Bone,
  Bonfire,
  Book,
  Bottle,
  Buildings2,
  Bus,
  Calculator,
  Camera,
  Card,
  CardReceive,
  CartLarge2,
  CartPlus,
  Cat,
  ChefHat,
  ClapperboardPlay,
  CodeSquare,
  Compass,
  Cosmetic,
  CupHot,
  Diploma,
  Donut,
  Dumbbell,
  ElectricRefueling,
  Gamepad,
  GasStation,
  Globus,
  HandMoney,
  HandStars,
  HeartPulse,
  HeadphonesRound,
  Hiking,
  House,
  KickScooter,
  Leaf,
  Map,
  MedicalKit,
  MeditationRound,
  Mailbox,
  MoneyBag,
  MusicNote,
  PaintRoller,
  Palette,
  Paw,
  Pills,
  PlayCircle,
  Repeat,
  Routing,
  Running,
  Safe2,
  Sale,
  Screencast,
  ShieldCheck,
  Shop,
  SmartVacuumCleaner,
  Sofa,
  SquareAcademicCap,
  Stethoscope,
  Suitcase,
  Sun,
  Swimming,
  TickerStar,
  Tram,
  UserHeart,
  UsersGroupTwoRounded,
  WashingMachine,
  WaterSun,
  WiFiRouter,
  Wineglass,
} from "@solar-icons/react";

import type { CategoryIconId } from "./category-icon-preset";

/*
 * Všechny Solar ikony mají stejný komponentový typ.
 * Použití typeof Banknote se vyhne ručnímu napodobování
 * interního ForwardRef typu balíčku.
 */
type SolarCategoryIconComponent = typeof Banknote;

export const CATEGORY_ICON_COMPONENTS = {
  // Peníze a práce
  salary: Banknote,
  business: Buildings2,
  investments: TickerStar,
  gift: HandStars,
  donation: HandMoney,
  coins: MoneyBag,
  refund: CardReceive,
  subscriptions: Repeat,
  card: Card,
  savings: Safe2,
  discount: Sale,
  fees: Bill,

  // Domov a služby
  housing: House,
  utilities: BillList,
  insurance: ShieldCheck,
  furniture: Sofa,
  bedroom: Bed,
  bathroom: Bath,
  appliances: WashingMachine,
  cleaning: SmartVacuumCleaner,
  repairs: PaintRoller,
  internet: WiFiRouter,
  mailbox: Mailbox,

  // Jídlo a pití
  groceries: CartLarge2,
  dining: ChefHat,
  coffee: CupHot,
  drinks: Bottle,
  desserts: Donut,
  wine: Wineglass,

  // Doprava a cestování
  transport: Routing,
  travel: Compass,
  bus: Bus,
  tram: Tram,
  scooter: KickScooter,
  fuel: GasStation,
  charging: ElectricRefueling,
  cycling: Bicycling,
  luggage: Suitcase,
  map: Map,
  globe: Globus,

  // Zdraví a péče
  healthcare: HeartPulse,
  drugstore: Pills,
  "medical-kit": MedicalKit,
  doctor: Stethoscope,
  "first-aid": AdhesivePlaster,
  wellness: MeditationRound,
  cosmetics: Cosmetic,

  // Nákupy
  clothing: Bag,
  shopping: Shop,
  "online-shopping": CartPlus,

  // Volný čas a sport
  entertainment: ClapperboardPlay,
  sport: Dumbbell,
  music: MusicNote,
  photography: Camera,
  streaming: PlayCircle,
  art: Palette,
  running: Running,
  swimming: Swimming,
  hiking: Hiking,
  headphones: HeadphonesRound,
  gaming: Gamepad,

  // Rodina a osobní
  family: UsersGroupTwoRounded,
  children: UserHeart,
  pets: Paw,
  cat: Cat,
  "pet-bone": Bone,

  // Vzdělání
  education: SquareAcademicCap,
  books: Book,
  courses: Diploma,
  calculator: Calculator,

  // Technologie
  technology: Screencast,
  software: CodeSquare,

  // Příroda
  garden: Leaf,
  camping: Bonfire,
  weather: Sun,
  beach: WaterSun,

  // Ostatní
  "other-income": AddCircle,
  "other-expense": BillCross,
} as const satisfies Record<CategoryIconId, SolarCategoryIconComponent>;

export function getCategoryIconComponent(
  icon: CategoryIconId,
): SolarCategoryIconComponent {
  return CATEGORY_ICON_COMPONENTS[icon];
}
