import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { AuthRetryState } from "@/components/auth/AuthRetryState";
import { UserInitializer } from "@/components/UserInitializer";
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
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      }
    >
      <ProtectedAuthGuard>{children}</ProtectedAuthGuard>
    </Suspense>
  );
}
