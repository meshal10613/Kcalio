import type { Metadata } from "next";
import { AdminFoodRequestsPanel } from "@/components/dashboard/AdminFoodsManager";

export const metadata: Metadata = {
  title: "Food Requests",
};

export default function AdminRequestsPage() {
  return <AdminFoodRequestsPanel />;
}
