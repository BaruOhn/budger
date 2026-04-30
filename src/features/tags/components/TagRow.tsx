import { MoreVertical, Tag as TagIcon } from "lucide-react";
import { Tag } from "../types";

export default function TagRow({ 
  tag, 
  onEdit 
}: { 
  tag: Tag; 
  onEdit: (tag: Tag) => void;
}) {
  return (
    <div className="group flex items-center justify-between py-4 px-4 md:px-6 transition-colors hover:bg-surface-hover/30">
      <div className="flex items-center gap-4">
        <div 
          className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-accent"
          style={{ color: tag.color }}
        >
          <TagIcon size={20} />
        </div>
        <span className="text-base font-bold text-foreground">{tag.name}</span>
      </div>
      
      <button 
        onClick={() => onEdit(tag)}
        className="p-2 text-foreground-muted transition-colors hover:bg-primary rounded-lg hover:text-accent"
      >
        <MoreVertical size={18} />
      </button>
    </div>
  );
}