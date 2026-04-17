import Card from "@/components/shared/Card";
import { DashboardOverview } from "@/types/dashboard";
import { formatCurrency } from "@/lib/currency";
import { ChevronDown, WalletCards } from "lucide-react";

export default function SummaryCard({
  data,
}: {
  data: DashboardOverview;
}) {
  return (
    <Card className="p-6 bg-surface">
      <div className="flex h-full flex-col justify-between">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-accent/12 p-3 text-accent">
              <WalletCards size={20} />
            </div>

            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-black tracking-tight text-foreground">
                {data.monthLabel}
              </h2>
              <ChevronDown size={18} className="text-foreground/45" />
            </div>
          </div>
        </div>

        <div className="mt-8">
          <p className="text-xs font-bold uppercase tracking-widest text-foreground/40">
            Předpověď
          </p>
          <p className="mt-2 text-3xl font-extrabold tracking-tighter text-foreground">
            {formatCurrency(data.forecastAmount)}
          </p>
        </div>
      </div>
    </Card>
  );
}