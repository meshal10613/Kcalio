import type { Metadata } from "next";
import { CategoriesShowcaseView } from "@/components/dashboard/CategoriesShowcaseView";

export const metadata: Metadata = {
  title: "Food Categories",
};

export default function CategoriesShowcasePage() {
  return <CategoriesShowcaseView />;
}
