import DashboardPage from "@/components/dashboard/DashboardPage";
import { dashboardData } from "@/data/dashboard";

export default function HomePage() {
  return <DashboardPage data={dashboardData} />;
}