import { Suspense } from "react";
import type { Metadata } from "next";
import { RegisterView } from "@/components/auth/RegisterView";
import { RegisterSkeleton } from "@/components/skeletons/PageSkeletons";

export const metadata: Metadata = {
  title: "Create Account",
  description:
    "Create your free Kcalio account for personalized nutrition goals, Bangladeshi food calorie tracking, and workout logging.",
  alternates: {
    canonical: "/register",
  },
};

export default function RegisterPage() {
  return (
    <Suspense fallback={<RegisterSkeleton />}>
      <RegisterView />
    </Suspense>
  );
}
