import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};
import { AuthRetryState } from "@/components/auth/AuthRetryState";
import { UserInitializer } from "@/components/UserInitializer";
import { AppShellSkeleton } from "@/components/skeletons/PageSkeletons";
import { getServerAuthState } from "@/lib/server-api";

async function ProtectedAuthGuard({ children }: { children: ReactNode }) {
  const auth = await getServerAuthState();
  if (auth.status === "transient_error") {
    return <AuthRetryState httpStatus={auth.httpStatus} />;
  }
  if (auth.status !== "authenticated") {
    redirect("/login");
  }
  const user = auth.user;
  if (user.mustChangePassword) {
    redirect("/change-password");
  }

  return (
    <>
      <UserInitializer initialUser={user} />
      {children}
    </>
  );
}

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AppShellSkeleton />}>
      <ProtectedAuthGuard>{children}</ProtectedAuthGuard>
    </Suspense>
  );
}
