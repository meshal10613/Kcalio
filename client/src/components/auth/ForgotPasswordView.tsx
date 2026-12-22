"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Loader2, Mail } from "lucide-react";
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
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const [devPreviewUrl, setDevPreviewUrl] = useState<string | null>(null);

  const [forgotPassword, { isLoading }] = useForgotPasswordMutation();

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);
    setDevPreviewUrl(null);

    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message || "Enter a valid email.");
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
      setErrorMsg(msg);
      toast.error(msg);
    }
  }

  return (
    <Card className="border-border/70 bg-card/95 shadow-lg backdrop-blur-xs">
      <CardHeader className="space-y-1.5">
        <CardTitle className="text-2xl font-bold tracking-tight">
          Forgot password
        </CardTitle>
        <CardDescription>
          Enter your email address and we will send you a secure reset link.
        </CardDescription>
      </CardHeader>

      {sentMessage ? (
        <CardContent className="space-y-4">
          <div
            role="status"
            className="flex items-start gap-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-sm text-emerald-700 dark:text-emerald-300"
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
          <Button asChild variant="outline" className="h-10 w-full">
            <Link href="/login">
              <ArrowLeft className="size-4" aria-hidden="true" />
              Return to sign in
            </Link>
          </Button>
        </CardContent>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          <CardContent className="space-y-4">
            {errorMsg && (
              <div
                role="alert"
                className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
              >
                {errorMsg}
              </div>
            )}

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
                    if (errorMsg) setErrorMsg(null);
                  }}
                  aria-invalid={errorMsg ? "true" : "false"}
                  className="h-10 pl-9"
                />
              </div>
            </div>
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
                  Sending link...
                </>
              ) : (
                "Send Reset Link"
              )}
            </Button>
            <Button asChild variant="ghost" className="h-9 w-full">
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
