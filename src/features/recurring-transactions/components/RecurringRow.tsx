import { MoreVertical, CalendarDays } from "lucide-react";
import TransactionIcon from "@/features/transactions/components/TransactionIcon";
import { formatCurrency } from "@/shared/lib/formatters";
import { RecurringTransaction } from "../types";

const frequencyLabels: Record<string, string> = {
  daily: "Denně",
  weekly: "Týdně",
  monthly: "Měsíčně",
  yearly: "Ročně",
};

export default function RecurringRow({ 
  item, 
  onEdit 
}: { 
  item: RecurringTransaction; 
  onEdit: (item: RecurringTransaction) => void;
}) {
  return (
    <div className="group flex items-center justify-between py-4 px-4 md:px-6 transition-colors hover:bg-surface-hover/30">
      <div className="flex items-center gap-4 min-w-0">
        <TransactionIcon icon={item.categoryIcon as any} type={item.type} />
        
        <div className="min-w-0">
          <p className="truncate text-base font-extrabold text-foreground">{item.label}</p>
          <div className="flex items-center gap-2 text-xs font-bold text-foreground-muted uppercase tracking-wider">
            <span>{frequencyLabels[item.frequency]}</span>
            <span className="h-1 w-1 rounded-full bg-border" />
            <span className="flex items-center gap-1">
              <CalendarDays size={12} />
              Příště: {new Date(item.nextDate).toLocaleDateString('cs-CZ')}
            </span>
          </div>
        </div>
      </div>
      
      <div className="flex items-center gap-4">
        <p className="text-base font-black text-foreground whitespace-nowrap">
          {formatCurrency(item.amount)}
        </p>
        <button 
          onClick={() => onEdit(item)}
          className="p-2 text-foreground-muted transition-colors hover:bg-primary rounded-lg hover:text-accent"
        >
          <MoreVertical size={18} />
        </button>
      </div>
    </div>
  );
}