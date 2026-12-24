import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthRetryState } from "@/components/auth/AuthRetryState";
import { AuthCardSkeleton } from "@/components/skeletons/PageSkeletons";
import { getServerAuthState } from "@/lib/server-api";
import { Role } from "@/types/enum";

async function RootRedirector() {
  const auth = await getServerAuthState();
  if (auth.status === "transient_error") {
    return <AuthRetryState httpStatus={auth.httpStatus} />;
  }
  if (auth.status === "authenticated") {
    if (auth.user.mustChangePassword) {
      redirect("/change-password");
    }
    redirect(auth.user.role === Role.ADMIN ? "/admin" : "/dashboard");
  }
  redirect("/login");
  return null;
}

export default function HomePage() {
  return (
    <Suspense fallback={<AuthCardSkeleton />}>
      <RootRedirector />
    </Suspense>
  );
}
