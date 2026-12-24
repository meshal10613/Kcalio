import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginView } from "@/components/auth/LoginView";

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
    <Suspense
      fallback={
        <div className="h-[400px] animate-pulse rounded-xl border bg-card" />
      }
    >
      <LoginView />
    </Suspense>
  );
}
