import TransactionsPage from "@/components/transactions/TransactionsPage";
import { transactionsPageData } from "@/data/transactions";

export default function TransactionsRoute() {
  return <TransactionsPage data={transactionsPageData} />;
}