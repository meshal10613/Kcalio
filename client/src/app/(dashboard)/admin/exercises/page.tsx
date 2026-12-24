import type { Metadata } from "next";
import { AdminExercisesView } from "@/components/dashboard/AdminExercisesView";

export const metadata: Metadata = {
  title: "Workout Catalog",
};

export default function AdminExercisesPage() {
  return <AdminExercisesView />;
}
