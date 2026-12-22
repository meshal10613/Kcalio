import type { Metadata } from "next";
import { UserDashboardView } from "@/components/dashboard/UserDashboardView";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default function DashboardPage() {
  return <UserDashboardView />;
}
