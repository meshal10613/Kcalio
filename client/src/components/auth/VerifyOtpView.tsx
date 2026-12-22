"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  KeyRound,
  Loader2,
  Mail,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { SessionLimitModal } from "@/components/auth/SessionLimitModal";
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
import { verifyOtpSchema } from "@/lib/validations";
import {
  useSendOtpMutation,
  useVerifyOtpMutation,
  type ApiAuthErrorData,
} from "@/store/api/authApi";

export function VerifyOtpView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get("email") || "";

  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState("");
  const [devPreviewOtp, setDevPreviewOtp] = useState<string | null>(() => {
    if (
      process.env.NODE_ENV !== "production" &&
      initialEmail &&
      typeof window !== "undefined"
    ) {
      return sessionStorage.getItem(
        `kcalio_dev_otp:${initialEmail.toLowerCase()}`,
      );
    }
    return null;
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [sessionModalOpen, setSessionModalOpen] = useState(false);
  const [sessionCounts, setSessionCounts] = useState({
    active: 3,
    max: 3,
  });

  const [verifyOtp, { isLoading: isVerifying }] = useVerifyOtpMutation();
  const [sendOtp, { isLoading: isResending }] = useSendOtpMutation();

  async function executeVerify(
    targetEmail: string,
    targetOtp: string,
    forceReplaceSessions = false,
  ) {
    setFormError(null);
    const res = await verifyOtp({
      email: targetEmail,
      otp: targetOtp,
      forceReplaceSessions,
    });

    if ("error" in res) {
      const errData = (res.error as { data?: ApiAuthErrorData })?.data;
      if (
        errData?.code === "SESSION_LIMIT_REACHED" &&
        !forceReplaceSessions
      ) {
        setSessionCounts({
          active: errData.activeSessions ?? 3,
          max: errData.maxSessions ?? 3,
        });
        setSessionModalOpen(true);
        return;
      }

      const message =
        errData?.error || "Invalid or expired OTP code. Please try again.";
      setSessionModalOpen(false);
      setFormError(message);
      toast.error(message);
      return;
    }

    if (typeof window !== "undefined") {
      sessionStorage.removeItem(
        `kcalio_dev_otp:${targetEmail.toLowerCase()}`,
      );
    }
    setSessionModalOpen(false);
    toast.success("Email verified! Welcome to Kcalio.");

    if (res.data?.user?.needsOnboarding) {
      router.replace("/onboarding");
    } else {
      router.replace("/dashboard");
    }
    router.refresh();
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);

    const parsed = verifyOtpSchema.safeParse({ email, otp });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message || "Enter your 6-digit OTP.");
      return;
    }

    await executeVerify(parsed.data.email, parsed.data.otp, false);
  }

  async function handleResendOtp() {
    setFormError(null);
    if (!email.trim()) {
      setFormError("Please enter your email address first.");
      return;
    }

    try {
      const res = await sendOtp({ email: email.trim() }).unwrap();
      if (res.devPreviewOtp) {
        setDevPreviewOtp(res.devPreviewOtp);
      }
      toast.success(res.message);
    } catch (err: unknown) {
      const msg =
        (err as { data?: { error?: string } })?.data?.error ||
        "Failed to resend OTP.";
      setFormError(msg);
      toast.error(msg);
    }
  }

  return (
    <>
      <Card className="border-border/70 bg-card/95 shadow-lg backdrop-blur-xs">
        <CardHeader className="space-y-1.5">
          <CardTitle className="text-2xl font-bold tracking-tight">
            Verify your account
          </CardTitle>
          <CardDescription>
            Enter the 6-digit OTP code sent to your email address to activate
            your account.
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

            {process.env.NODE_ENV !== "production" && devPreviewOtp && (
              <div className="rounded-lg border border-primary/30 bg-primary/10 px-3.5 py-2.5 text-xs text-foreground">
                <p className="font-semibold">
                  Dev OTP Preview (email delivery mocked locally)
                </p>
                <p className="mt-0.5 font-mono text-base font-bold tracking-widest text-primary">
                  {devPreviewOtp}
                </p>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="otp-email">Email address</Label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="otp-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  className="h-10 pl-9"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="otp-code">6-Digit OTP Code</Label>
                <button
                  type="button"
                  disabled={isResending}
                  onClick={handleResendOtp}
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline disabled:opacity-50"
                >
                  <RefreshCw
                    className={
                      isResending ? "size-3 animate-spin" : "size-3"
                    }
                    aria-hidden="true"
                  />
                  Resend code
                </button>
              </div>
              <div className="relative">
                <KeyRound
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="otp-code"
                  name="otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  required
                  placeholder="123456"
                  value={otp}
                  onChange={(e) => {
                    setOtp(e.target.value.replace(/\D/g, "").slice(0, 6));
                    if (formError) setFormError(null);
                  }}
                  aria-invalid={formError ? "true" : "false"}
                  className="h-11 pl-9 font-mono text-lg tracking-[0.35em]"
                />
              </div>
            </div>
          </CardContent>

          <CardFooter className="flex flex-col gap-3 pt-2">
            <Button
              type="submit"
              disabled={isVerifying}
              className="h-10 w-full font-medium"
            >
              {isVerifying ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Verifying &amp; Activating...
                </>
              ) : (
                "Verify OTP & Activate Account"
              )}
            </Button>

            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Back to Sign In
            </Link>
          </CardFooter>
        </form>
      </Card>

      <SessionLimitModal
        open={sessionModalOpen}
        activeSessions={sessionCounts.active}
        maxSessions={sessionCounts.max}
        isSubmitting={isVerifying}
        onConfirmContinue={() => executeVerify(email, otp, true)}
        onCancelSkip={() => {
          setSessionModalOpen(false);
          setFormError(
            "Verification paused because 3 active sessions are already open.",
          );
        }}
      />
    </>
  );
}
