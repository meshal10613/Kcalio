import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthRetryState } from "@/components/auth/AuthRetryState";
import { getServerAuthState } from "@/lib/server-api";

async function RootRedirector() {
  const auth = await getServerAuthState();
  if (auth.status === "transient_error") {
    return <AuthRetryState httpStatus={auth.httpStatus} />;
  }
  if (auth.status === "authenticated") {
    if (auth.user.mustChangePassword) {
      redirect("/change-password");
    }
    redirect(auth.user.role === "ADMIN" ? "/admin" : "/dashboard");
  }
  redirect("/login");
  return null;
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      }
    >
      <RootRedirector />
    </Suspense>
  );
}
