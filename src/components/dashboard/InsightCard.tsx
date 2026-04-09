import Card from "@/components/shared/Card";
import { DashboardInsight } from "@/types/dashboard";
import { Lightbulb } from "lucide-react";

export default function InsightCard({
  data,
}: {
  data: DashboardInsight;
}) {
  return (
    <Card className="p-6 bg-secondary">
      <div className="flex h-full items-start gap-4">
        <div className="rounded-2xl bg-accent/12 p-3 text-accent">
          <Lightbulb size={20} />
        </div>

        <div className="min-w-0">
          <h2 className="text-xl font-black tracking-tight text-foreground">
            {data.title}
          </h2>
          <p className="mt-2 text-sm leading-6 text-foreground/75">
            {data.message}
          </p>
        </div>
      </div>
    </Card>
  );
}