import SavingsPage from "@/components/savings/SavingsPage";
import { savingsPageData } from "@/data/savings";

export default function SavingsRoute() {
  return <SavingsPage data={savingsPageData} />;
}