import { Suspense } from "react";
import type { Metadata } from "next";
import { ResetPasswordView } from "@/components/auth/ResetPasswordView";

export const metadata: Metadata = {
  title: "Reset Password",
  robots: { index: false, follow: false },
};

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="h-[400px] animate-pulse rounded-xl border bg-card" />
      }
    >
      <ResetPasswordView />
    </Suspense>
  );
}
