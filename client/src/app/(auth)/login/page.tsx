import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginView } from "@/components/auth/LoginView";

export const metadata: Metadata = {
  title: "Sign In",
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
