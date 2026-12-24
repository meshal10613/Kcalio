import type { Metadata } from "next";
import { ChangePasswordView } from "@/components/auth/ChangePasswordView";

export const metadata: Metadata = {
  title: "Change Password",
  robots: { index: false, follow: false },
};

export default function ChangePasswordPage() {
  return <ChangePasswordView />;
}
