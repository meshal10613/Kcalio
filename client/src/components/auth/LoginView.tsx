"use client";

import { useState, type FormEvent } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Leaf,
  Loader2,
  Lock,
  Mail,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";

const SessionLimitModal = dynamic(
  () =>
    import("@/components/auth/SessionLimitModal").then(
      (m) => m.SessionLimitModal
    ),
  { ssr: false }
);
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginSchema } from "@/lib/validations";
import { useTranslation } from "@/i18n/I18nProvider";
import { Role } from "@/types/enum";
import {
  useLoginMutation,
  type ApiAuthErrorData,
} from "@/store/api/authApi";
import { useGetPublicSiteSettingsQuery } from "@/store/api/settingsApi";

export function LoginView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useTranslation();
  const callbackUrl = searchParams.get("callbackUrl");
  const safeCallback =
    callbackUrl && callbackUrl.startsWith("/") && !callbackUrl.startsWith("//")
      ? callbackUrl
      : "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [sessionModalOpen, setSessionModalOpen] = useState(false);
  const [sessionCounts, setSessionCounts] = useState({
    active: 3,
    max: 3,
  });

  const [login, { isLoading }] = useLoginMutation();
  const { data: siteSettingsData } = useGetPublicSiteSettingsQuery();
  const siteSettings = siteSettingsData?.settings;

  async function executeLogin(
    targetEmail: string,
    targetPassword: string,
    forceReplaceSessions = false,
  ) {
    const res = await login({
      email: targetEmail,
      password: targetPassword,
      forceReplaceSessions,
    });

    if ("error" in res) {
      const errData = (res.error as { data?: ApiAuthErrorData })?.data;
      const code = errData?.code;

      if (code === "OTP_REQUIRED") {
        const nextEmail = errData?.email || targetEmail;
        if (
          process.env.NODE_ENV !== "production" &&
          errData?.devPreviewOtp &&
          typeof window !== "undefined"
        ) {
          sessionStorage.setItem(
            `kcalio_dev_otp:${nextEmail.toLowerCase()}`,
            errData.devPreviewOtp,
          );
        }
        toast.info(
          errData?.error ||
            "Please verify the OTP sent to your email to activate your account.",
        );
        router.push(`/verify-otp?email=${encodeURIComponent(nextEmail)}`);
        return;
      }

      if (code === "SESSION_LIMIT_REACHED" && !forceReplaceSessions) {
        setSessionCounts({
          active: errData?.activeSessions ?? 3,
          max: errData?.maxSessions ?? 3,
        });
        setSessionModalOpen(true);
        return;
      }

      const message =
        errData?.error || "Invalid email or password. Please try again.";
      setSessionModalOpen(false);
      toast.error(message);
      return;
    }

    setSessionModalOpen(false);
    toast.success("Welcome back!");

    if (res.data?.user?.mustChangePassword) {
      router.replace("/change-password");
    } else if (res.data?.user?.needsOnboarding) {
      router.replace("/onboarding");
    } else {
      const roleDefault = res.data?.user?.role === Role.ADMIN ? "/admin" : "/dashboard";
      router.replace(safeCallback === "/dashboard" ? roleDefault : safeCallback);
    }
    router.refresh();
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message || "Invalid credentials.");
      return;
    }

    await executeLogin(parsed.data.email, parsed.data.password, false);
  }

  async function handleReplaceSessionsConfirm() {
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setSessionModalOpen(false);
      return;
    }
    await executeLogin(parsed.data.email, parsed.data.password, true);
  }

  function handleReplaceSessionsCancel() {
    setSessionModalOpen(false);
    const msg =
      "Sign in cancelled. You can choose Continue to close your 3 existing sessions.";
    toast.info(msg);
  }

  return (
    <>
      <Card className="kcalio-card-enter rounded-3xl border-border/70 bg-card/95 shadow-xl shadow-emerald-950/5 backdrop-blur dark:shadow-black/30">
        <CardHeader className="space-y-1.5 px-6 pt-2 sm:px-8">
          <div className="mb-2 flex size-12 items-center justify-center rounded-2xl bg-lime-400/15 text-emerald-700 ring-1 ring-lime-500/25 dark:text-lime-300" aria-hidden="true">
            <Leaf className="size-6" />
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight text-foreground sm:text-[1.7rem]">
            {t("auth.login.title")}
          </CardTitle>
          <CardDescription>
            {t("auth.login.subtitle")}
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit} noValidate>
          <CardContent className="space-y-4 px-6 sm:px-8">
            {siteSettings?.maintenanceMode && (
              <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-200">
                {siteSettings.announcementBanner ||
                  "Maintenance mode is active. Only administrators can sign in."}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="login-email">{t("auth.login.email")}</Label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  spellCheck={false}
                  autoCapitalize="none"
                  autoCorrect="off"
                  enterKeyHint="next"
                  required
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                  }}
                  className="h-11 rounded-xl bg-background/60 pl-9"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="login-password">{t("auth.login.password")}</Label>
                <Link
                  href="/forgot-password"
                  className="-my-2 inline-flex min-h-10 items-center rounded-lg px-1 text-xs font-semibold text-emerald-700 hover:underline focus-visible:outline-2 focus-visible:outline-ring dark:text-lime-300"
                >
                  {t("auth.login.forgot")}
                </Link>
              </div>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  enterKeyHint="done"
                  required
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                  }}
                  className="h-11 rounded-xl bg-background/60 pr-11 pl-9"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-pressed={showPassword}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute top-1/2 right-1 flex size-10 -translate-y-1/2 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" aria-hidden="true" />
                  ) : (
                    <Eye className="size-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {process.env.NODE_ENV !== "production" && (
              <div className="space-y-1 rounded-2xl border border-border/60 bg-accent/60 px-3.5 py-2.5 text-xs text-muted-foreground">
                <p className="font-medium text-foreground">
                  Seeded dev admin account
                </p>
                <p className="font-mono">
                  admin@kcalio.local / KcalioAdmin@2026
                </p>
              </div>
            )}
          </CardContent>

          <CardFooter className="flex flex-col gap-2 border-t-0 bg-transparent px-6 pt-2 pb-2 sm:px-8">
            <Button
              type="submit"
              disabled={isLoading}
              className="h-11 w-full rounded-xl bg-lime-400 font-semibold text-emerald-950 shadow-md shadow-lime-500/25 transition hover:bg-lime-300 focus-visible:ring-2 focus-visible:ring-lime-500 focus-visible:ring-offset-2 dark:shadow-lime-400/10"
            >
              {isLoading ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  {t("auth.login.submitting")}
                </>
              ) : (
                <>
                  {t("auth.login.submit")}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </>
              )}
            </Button>

            {(siteSettings?.registrationEnabled ?? true) && (
              <p className="flex flex-wrap items-center justify-center gap-x-1 text-center text-sm text-muted-foreground">
                {t("auth.login.new")}{" "}
                <Link
                  href="/register"
                  className="inline-flex min-h-10 items-center gap-1 rounded-lg px-1 font-semibold text-emerald-700 hover:underline focus-visible:outline-2 focus-visible:outline-ring dark:text-lime-300"
                >
                  <UserPlus className="size-3.5" aria-hidden="true" />
                  {t("auth.login.create")}
                </Link>
              </p>
            )}
          </CardFooter>
        </form>
      </Card>

      <SessionLimitModal
        open={sessionModalOpen}
        activeSessions={sessionCounts.active}
        maxSessions={sessionCounts.max}
        isSubmitting={isLoading}
        onConfirmContinue={handleReplaceSessionsConfirm}
        onCancelSkip={handleReplaceSessionsCancel}
      />
    </>
  );
}
