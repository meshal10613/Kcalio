import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { AuthRetryState } from "@/components/auth/AuthRetryState";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { AppShellSkeleton } from "@/components/skeletons/PageSkeletons";
import { getServerAuthState } from "@/lib/server-api";

async function AdminRoleGuard({ children }: { children: ReactNode }) {
  const auth = await getServerAuthState();
  if (auth.status === "transient_error") {
    return <AuthRetryState httpStatus={auth.httpStatus} />;
  }
  if (auth.status !== "authenticated") {
    redirect("/login");
  }
  if (auth.user.role !== "ADMIN") {
    redirect("/dashboard");
  }

  return <DashboardShell>{children}</DashboardShell>;
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AppShellSkeleton />}>
      <AdminRoleGuard>{children}</AdminRoleGuard>
    </Suspense>
  );
}
