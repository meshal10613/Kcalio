"use client";

import { useState, type FormEvent } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2, Lock, Mail, UserPlus } from "lucide-react";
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
  const [formError, setFormError] = useState<string | null>(null);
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
    setFormError(null);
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
      setFormError(message);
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
    setFormError(null);

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message || "Invalid credentials.");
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
    setFormError(msg);
    toast.info(msg);
  }

  return (
    <>
      <Card className="rounded-3xl border-border/70 bg-card shadow-sm">
        <CardHeader className="space-y-1.5">
          <CardTitle className="text-2xl font-bold tracking-tight">
            {t("auth.login.title")}
          </CardTitle>
          <CardDescription>
            {t("auth.login.subtitle")}
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit} noValidate>
          <CardContent className="space-y-4">
            {formError && (
              <div
                role="alert"
                className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
              >
                {formError}
              </div>
            )}

            {siteSettings?.maintenanceMode && (
              <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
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
                    if (formError) setFormError(null);
                  }}
                  aria-invalid={formError ? "true" : "false"}
                  className="h-10 pl-9"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="login-password">{t("auth.login.password")}</Label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-medium text-primary hover:underline"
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
                    if (formError) setFormError(null);
                  }}
                  aria-invalid={formError ? "true" : "false"}
                  className="h-10 pr-10 pl-9"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-pressed={showPassword}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute top-1/2 right-2.5 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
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
              <div className="space-y-1 rounded-lg border border-border/60 bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
                <p className="font-medium text-foreground">
                  Seeded dev admin account
                </p>
                <p className="font-mono">
                  admin@kcalio.local / KcalioAdmin@2026
                </p>
              </div>
            )}
          </CardContent>

          <CardFooter className="flex flex-col gap-3 pt-2">
            <Button
              type="submit"
              disabled={isLoading}
              className="h-10 w-full font-medium"
            >
              {isLoading ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  {t("auth.login.submitting")}
                </>
              ) : (
                t("auth.login.submit")
              )}
            </Button>

            {(siteSettings?.registrationEnabled ?? true) && (
              <p className="text-center text-xs text-muted-foreground">
                {t("auth.login.new")}{" "}
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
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
