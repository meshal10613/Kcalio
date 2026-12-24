import type { Metadata } from "next";
import { UserProfileView } from "@/components/dashboard/UserProfileView";

export const metadata: Metadata = {
  title: "Profile & Settings",
};

export default function CommonProfilePage() {
  return <UserProfileView />;
}
