import type { Metadata } from "next";
import { AdminMonitorView } from "@/components/dashboard/AdminMonitorView";

export const metadata: Metadata = {
  title: "System Monitor",
};

export default function AdminMonitorPage() {
  return <AdminMonitorView />;
}
