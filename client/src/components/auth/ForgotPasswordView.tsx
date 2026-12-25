"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Loader2,
  Mail,
} from "lucide-react";
import { toast } from "sonner";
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
import { forgotPasswordSchema } from "@/lib/validations";
import { useForgotPasswordMutation } from "@/store/api/authApi";

function isSafePreviewHref(value: string): boolean {
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function ForgotPasswordView() {
  const [email, setEmail] = useState("");
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const [devPreviewUrl, setDevPreviewUrl] = useState<string | null>(null);

  const [forgotPassword, { isLoading }] = useForgotPasswordMutation();

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setDevPreviewUrl(null);

    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message || "Enter a valid email.");
      return;
    }

    try {
      const res = await forgotPassword({ email: parsed.data.email }).unwrap();
      setSentMessage(res.message);
      if (res.devPreviewUrl) {
        setDevPreviewUrl(res.devPreviewUrl);
      }
      toast.success("Reset instructions sent if account exists.");
    } catch (err: unknown) {
      const msg =
        (err as { data?: { error?: string } })?.data?.error ||
        "Could not process password reset request.";
      toast.error(msg);
    }
  }

  return (
    <Card className="kcalio-card-enter rounded-3xl border-border/70 bg-card/95 shadow-xl shadow-emerald-950/5 backdrop-blur dark:shadow-black/30">
      <CardHeader className="items-center space-y-1.5 px-6 pt-2 text-center sm:px-8">
        <div className="mb-2 flex size-12 items-center justify-center rounded-2xl bg-lime-400/15 text-emerald-700 ring-1 ring-lime-500/25 dark:text-lime-300 mx-auto" aria-hidden="true">
          <KeyRound className="size-6" />
        </div>
        <CardTitle className="text-2xl font-bold tracking-tight text-foreground sm:text-[1.7rem]">
          Forgot password
        </CardTitle>
        <CardDescription>
          Enter your email address and we will send you a secure reset link.
        </CardDescription>
      </CardHeader>

      {sentMessage ? (
        <CardContent className="space-y-4 px-6 pb-2 sm:px-8">
          <div
            role="status"
            className="flex items-start gap-3 rounded-2xl border border-lime-500/30 bg-lime-400/10 p-4 text-sm text-emerald-800 dark:text-lime-200"
          >
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <div className="space-y-1.5">
              <p>{sentMessage}</p>
              {devPreviewUrl && isSafePreviewHref(devPreviewUrl) && (
                <p className="text-xs break-all">
                  Dev preview link:{" "}
                  <Link href={devPreviewUrl} className="font-semibold underline">
                    Reset Password Link
                  </Link>
                </p>
              )}
            </div>
          </div>
          <Button asChild variant="outline" className="h-11 w-full rounded-xl">
            <Link href="/login">
              <ArrowLeft className="size-4" aria-hidden="true" />
              Return to sign in
            </Link>
          </Button>
        </CardContent>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          <CardContent className="space-y-4 px-6 pb-2 sm:px-8">
            <div className="space-y-2">
              <Label htmlFor="forgot-email">Email address</Label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="forgot-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  spellCheck={false}
                  autoCapitalize="none"
                  autoCorrect="off"
                  enterKeyHint="send"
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
                  Sending link...
                </>
              ) : (
                <>
                  Send Reset Link
                  <ArrowRight className="size-4" aria-hidden="true" />
                </>
              )}
            </Button>
            <Button asChild variant="ghost" className="h-11 w-full rounded-xl text-muted-foreground hover:text-foreground">
              <Link href="/login">
                <ArrowLeft className="size-4" aria-hidden="true" />
                Back to sign in
              </Link>
            </Button>
          </CardFooter>
        </form>
      )}
    </Card>
  );
}
