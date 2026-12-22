import type { Metadata } from "next";
import { ChangePasswordView } from "@/components/auth/ChangePasswordView";

export const metadata: Metadata = {
  title: "Change Password",
};

export default function ChangePasswordPage() {
  return <ChangePasswordView />;
}
