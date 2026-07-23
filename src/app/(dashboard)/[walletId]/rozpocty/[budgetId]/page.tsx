import Link from "next/link";

import {
  ChevronLeft,
} from "lucide-react";

import BudgetSummaryChart from "@/features/budgets/components/BudgetSummaryChart";
import BudgetCategoryList from "@/features/budgets/components/BudgetCategoryList";
import BudgetTransactionList from "@/features/budgets/components/BudgetTransactionList";

import {
  getBudgetDetailData,
} from "@/features/budgets/queries";

import {
  Button,
} from "@/components/ui/Button";

interface BudgetDetailPageProps {
  params: Promise<{
    walletId: string;
    budgetId: string;
  }>;
}

export default async function BudgetDetailPage({
  params,
}: BudgetDetailPageProps) {
  const {
    walletId,
    budgetId,
  } = await params;

  const data =
    await getBudgetDetailData(
      walletId,
      budgetId,
    );

  if (!data) {
    return (
      <p className="p-8 text-center text-foreground-muted">
        Rozpočet nenalezen.
      </p>
    );
  }

  return (
    <div className="flex w-full max-w-5xl flex-col gap-10 py-6 pl-4">
      <nav>
        <Button
          asChild
          variant="ghost"
          className="-ml-4 w-auto gap-2 hover:text-primary"
        >
          <Link
            href={`/${walletId}/rozpocty?month=${data.monthKey}`}
          >
            <ChevronLeft
              size={20}
            />

            Zpět na rozpočty
          </Link>
        </Button>
      </nav>

      <header>
        <p className="text-sm font-extrabold uppercase tracking-widest text-foreground-muted">
          Detail rozpočtu
        </p>

        <h1 className="mt-2 text-3xl font-black tracking-tight text-foreground md:text-4xl">
          {data.name}
        </h1>
      </header>

      <BudgetSummaryChart
        total={data.total}
        spent={data.spent}
      />

      {data.showCategories &&
        data.categories &&
        data.categories.length >
          0 && (
          <BudgetCategoryList
            categories={
              data.categories
            }
          />
        )}

      <BudgetTransactionList
        walletId={walletId}
        budgetId={budgetId}
        transactions={
          data.transactions
        }
      />
    </div>
  );
}