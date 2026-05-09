"use client";

import { MoreVertical, CalendarDays, Edit2, Trash2 } from "lucide-react";
import TransactionIcon from "@/features/transactions/components/TransactionIcon";
import { formatCurrency } from "@/lib/formatters";
import { RecurringTransaction } from "../types";

const frequencyLabels: Record<string, string> = {
  daily: "Denně",
  weekly: "Týdně",
  monthly: "Měsíčně",
  yearly: "Ročně",
};

export default function RecurringRow({ 
  item, 
  onEdit,
  onDelete
}: { 
  item: RecurringTransaction; 
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="group relative flex items-center justify-between py-4 px-4 md:px-6 transition-colors hover:bg-surface-hover/30">
      
      {/* Tlačítka rychlých akcí */}
      <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 bg-surface-hover/80 pl-4 z-10">
        <button onClick={onEdit} className="flex h-10 w-10 items-center justify-center rounded-full text-foreground-muted hover:text-accent hover:bg-background/50">
          <Edit2 size={16} />
        </button>
        <button onClick={onDelete} className="flex h-10 w-10 items-center justify-center rounded-full text-foreground-muted hover:text-error hover:bg-background/50">
          <Trash2 size={16} />
        </button>
      </div>

      <div className="flex items-center gap-4 min-w-0 group-hover:pr-28 transition-all w-full">
        <TransactionIcon icon={item.categoryIcon as any} type={item.type} />
        
        <div className="min-w-0 flex-1">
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
      
        <div className="text-right">
          <p className="text-base font-black text-foreground whitespace-nowrap">
            {item.type === "income" && "+ "}
            {formatCurrency(item.amount)}
          </p>
        </div>
      </div>
    </div>
  );
}