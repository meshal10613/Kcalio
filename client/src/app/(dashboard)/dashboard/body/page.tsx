import type { Metadata } from "next";
import { BodyMetricsView } from "@/components/dashboard/BodyMetricsView";

export const metadata: Metadata = {
  title: "Body Architecture & History",
};

export default function BodyMetricsPage() {
  return <BodyMetricsView />;
}
