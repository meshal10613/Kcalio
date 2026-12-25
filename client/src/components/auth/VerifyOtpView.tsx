"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Loader2,
  Mail,
  RefreshCw,
  ShieldCheck,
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

    const parsed = verifyOtpSchema.safeParse({ email, otp });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message || "Enter your 6-digit OTP.");
      return;
    }

    await executeVerify(parsed.data.email, parsed.data.otp, false);
  }

  async function handleResendOtp() {
    if (!email.trim()) {
      toast.error("Please enter your email address first.");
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
      toast.error(msg);
    }
  }

  return (
    <>
      <Card className="kcalio-card-enter rounded-3xl border-border/70 bg-card/95 shadow-xl shadow-emerald-950/5 backdrop-blur dark:shadow-black/30">
        <CardHeader className="items-center space-y-1.5 px-6 pt-2 text-center sm:px-8">
          <div className="mb-2 flex size-12 items-center justify-center rounded-2xl bg-lime-400/15 text-emerald-700 ring-1 ring-lime-500/25 dark:text-lime-300 mx-auto" aria-hidden="true">
            <ShieldCheck className="size-6" />
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight text-foreground sm:text-[1.7rem]">
            Verify your account
          </CardTitle>
          <CardDescription>
            Enter the 6-digit OTP code sent to your email address to activate
            your account.
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit} noValidate>
          <CardContent className="space-y-4 px-6 sm:px-8">
            {process.env.NODE_ENV !== "production" && devPreviewOtp && (
              <div className="rounded-2xl border border-lime-500/30 bg-lime-400/10 px-3.5 py-2.5 text-xs text-foreground">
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
                  }}
                  className="h-11 rounded-xl bg-background/60 pl-9"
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
                  className="-my-2 inline-flex min-h-10 items-center gap-1 rounded-lg px-1 text-xs font-semibold text-emerald-700 hover:underline focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50 dark:text-lime-300"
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
                  }}
                  className="h-14 rounded-2xl border-lime-500/40 bg-background/60 text-center font-mono text-2xl font-bold tracking-[0.45em] text-foreground [text-indent:0.45em] placeholder:text-muted-foreground/50 focus-visible:border-lime-500"
                />
              </div>
              <div
                className="flex items-center justify-center gap-1.5 pt-1"
                aria-hidden="true"
              >
                {Array.from({ length: 6 }, (_, index) => (
                  <span
                    key={index}
                    className={
                      index < otp.length
                        ? "h-1.5 w-8 rounded-full bg-lime-500 transition-colors"
                        : "h-1.5 w-8 rounded-full bg-muted transition-colors"
                    }
                  />
                ))}
              </div>
            </div>
          </CardContent>

          <CardFooter className="flex flex-col gap-2 border-t-0 bg-transparent px-6 pt-2 pb-2 sm:px-8">
            <Button
              type="submit"
              disabled={isVerifying}
              className="h-11 w-full rounded-xl bg-lime-400 font-semibold text-emerald-950 shadow-md shadow-lime-500/25 transition hover:bg-lime-300 focus-visible:ring-2 focus-visible:ring-lime-500 focus-visible:ring-offset-2 dark:shadow-lime-400/10"
            >
              {isVerifying ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Verifying &amp; Activating...
                </>
              ) : (
                <>
                  Verify OTP &amp; Activate Account
                  <ArrowRight className="size-4" aria-hidden="true" />
                </>
              )}
            </Button>

            <Link
              href="/login"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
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
          toast.info(
            "Verification paused because 3 active sessions are already open.",
          );
        }}
      />
    </>
  );
}
