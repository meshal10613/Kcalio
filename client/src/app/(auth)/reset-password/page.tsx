import { Suspense } from "react";
import type { Metadata } from "next";
import { ResetPasswordView } from "@/components/auth/ResetPasswordView";
import { ResetPasswordSkeleton } from "@/components/skeletons/PageSkeletons";

export const metadata: Metadata = {
  title: "Reset Password",
  robots: { index: false, follow: false },
};

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<ResetPasswordSkeleton />}>
      <ResetPasswordView />
    </Suspense>
  );
}
