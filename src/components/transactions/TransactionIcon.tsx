import {
  Bike,
  CircleDollarSign,
  Dumbbell,
  HeartPulse,
  House,
  ShoppingBag,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { TransactionIconKey, TransactionType } from "@/types/transactions";

function getIcon(icon: TransactionIconKey) {
  switch (icon) {
    case "food":
      return UtensilsCrossed;
    case "activity":
      return Dumbbell;
    case "salary":
      return CircleDollarSign;
    case "housing":
      return House;
    case "transport":
      return Bike;
    case "shopping":
      return ShoppingBag;
    case "health":
      return HeartPulse;
    default:
      return Wallet;
  }
}

export default function TransactionIcon({
  icon,
  type,
}: {
  icon: TransactionIconKey;
  type: TransactionType;
}) {
  const Icon = getIcon(icon);

  return (
    <div
      className={cn(
        "flex h-11 w-11 items-center justify-center rounded-full border",
        type === "income"
          ? "border-success/30 bg-success/10 text-success"
          : "border-secondary bg-primary text-foreground/85"
      )}
    >
      <Icon size={20} strokeWidth={2.1} />
    </div>
  );
}