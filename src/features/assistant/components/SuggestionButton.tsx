// src/features/assistant/components/SuggestionButton.tsx

export default function SuggestionButton({ 
  label, 
  onClick 
}: { 
  label: string; 
  onClick: (label: string) => void; 
}) {
  return (
    <button
      onClick={() => onClick(label)}
      className="flex h-full flex-col justify-between rounded-2xl border border-border/40 bg-surface p-5 text-left transition-all hover:border-accent/40 hover:bg-accent/5 active:scale-[0.98]"
    >
      <span className="text-sm font-bold leading-relaxed text-foreground/90">
        {label}
      </span>
    </button>
  );
}