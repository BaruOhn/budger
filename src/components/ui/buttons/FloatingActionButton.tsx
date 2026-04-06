import { Plus } from "lucide-react";

export default function FloatingActionButton() {
  return (
    <button
      type="button"
      aria-label="Přidat"
      className="fixed bottom-8 right-8 z-40 flex h-14 w-14 items-center justify-center rounded-2xl bg-surface border border-accent text-accent shadow-lg transition-all duration-200 hover:scale-105 hover:bg-accent hover:text-foreground"
    >
      <Plus size={28} />
    </button>
  );
}