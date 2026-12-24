import type { Metadata } from "next";
import { AdminSettingsView } from "@/components/dashboard/AdminSettingsView";

export const metadata: Metadata = {
  title: "Site Settings",
};

export default function AdminSettingsPage() {
  return <AdminSettingsView />;
}
