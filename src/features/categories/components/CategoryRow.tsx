import { MoreVertical } from "lucide-react";
import TransactionIcon from "@/features/transactions/components/TransactionIcon";
import { Category } from "../types";

export default function CategoryRow({ 
  category, 
  onEdit 
}: { 
  category: Category; 
  onEdit: (cat: Category) => void;
}) {
  return (
    <div className="group flex items-center justify-between py-4 px-4 md:px-6 transition-colors hover:bg-surface-hover/30">
      <div className="flex items-center gap-4">
        <TransactionIcon icon={category.icon as any} type={category.type} />
        <span className="text-base font-bold text-foreground">{category.name}</span>
      </div>
      
      <button 
        onClick={() => onEdit(category)}
        className="p-2 text-foreground-muted transition-colors hover:bg-primary rounded-lg hover:text-accent"
      >
        <MoreVertical size={18} />
      </button>
    </div>
  );
}