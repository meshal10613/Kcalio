import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginView } from "@/components/auth/LoginView";
import { LoginSkeleton } from "@/components/skeletons/PageSkeletons";

export const metadata: Metadata = {
  title: "Sign In",
  description:
    "Sign in to Kcalio to track your daily calories, macronutrients, body metrics, and workout burn.",
  alternates: {
    canonical: "/login",
  },
};

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginSkeleton />}>
      <LoginView />
    </Suspense>
  );
}
