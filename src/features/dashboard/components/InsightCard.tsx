import Card from "@/components/ui/Card";
import { Lightbulb } from "lucide-react";
import { DashboardInsight } from "../types";

export function InsightCard({ data }: { data: DashboardInsight }) {
  return (
    <Card className="bg-secondary/50 p-6 border-accent/10">
      <div className="flex items-start gap-5">
        <div className="rounded-2xl bg-accent/10 p-3 text-accent shadow-inner">
          <Lightbulb size={24} />
        </div>
        <div className="min-w-0">
          <h2 className="text-xl font-black tracking-tight text-foreground">
            {data.title}
          </h2>
          <p className="mt-2 text-sm font-medium leading-relaxed text-foreground-muted">
            {data.message}
          </p>
        </div>
      </div>
    </Card>
  );
}