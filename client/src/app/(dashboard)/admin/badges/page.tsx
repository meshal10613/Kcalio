import type { Metadata } from "next";
import { AdminBadgesView } from "@/components/dashboard/AdminBadgesView";

export const metadata: Metadata = {
  title: "Milestone Badges",
};

export default function AdminBadgesPage() {
  return <AdminBadgesView />;
}
