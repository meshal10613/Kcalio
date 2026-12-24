import type { Metadata } from "next";
import { AdminFoodsPanel } from "@/components/dashboard/AdminFoodsManager";

export const metadata: Metadata = {
  title: "Food Catalog",
};

export default function AdminFoodsPage() {
  return <AdminFoodsPanel />;
}
