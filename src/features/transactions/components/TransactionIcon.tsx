import {
  Bike,
  CircleDollarSign,
  Dumbbell,
  HeartPulse,
  House,
  ShoppingBag,
  UtensilsCrossed,
  Wallet,
  LucideIcon,
} from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { TransactionIconKey, TransactionType } from "../types";

const ICON_MAP: Record<TransactionIconKey, LucideIcon> = {
  food: UtensilsCrossed,
  activity: Dumbbell,
  salary: CircleDollarSign,
  housing: House,
  transport: Bike,
  shopping: ShoppingBag,
  health: HeartPulse,
  other: Wallet,
};

export default function TransactionIcon({
  icon,
  type,
}: {
  icon: TransactionIconKey;
  type: TransactionType;
}) {
  const Icon = ICON_MAP[icon] || ICON_MAP.other;

  return (
    <div
      className={cn(
        "flex h-11 w-11 items-center justify-center rounded-full border transition-colors",
        type === "income"
          ? "border-success/30 bg-success/10 text-success"
          : "border-secondary bg-primary text-foreground/85"
      )}
    >
      <Icon size={20} strokeWidth={2.1} />
    </div>
  );
}