import { Suspense } from "react";
import type { Metadata } from "next";
import { VerifyOtpView } from "@/components/auth/VerifyOtpView";

export const metadata: Metadata = {
  title: "Verify Account OTP",
  robots: { index: false, follow: false },
};

export default function VerifyOtpPage() {
  return (
    <Suspense fallback={null}>
      <VerifyOtpView />
    </Suspense>
  );
}
