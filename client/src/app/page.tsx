import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getServerAuthUser } from "@/lib/server-api";

async function RootRedirector() {
  const user = await getServerAuthUser();
  if (user) {
    if (user.mustChangePassword) {
      redirect("/change-password");
    }
    redirect("/dashboard");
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
