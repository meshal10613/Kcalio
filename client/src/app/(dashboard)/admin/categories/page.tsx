import type { Metadata } from "next";
import { AdminCategoriesView } from "@/components/dashboard/AdminCategoriesView";

export const metadata: Metadata = {
  title: "Food Categories",
};

export default function AdminCategoriesPage() {
  return <AdminCategoriesView />;
}
