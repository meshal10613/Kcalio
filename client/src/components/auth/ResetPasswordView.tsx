"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LockKeyhole,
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
import { resetPasswordSchema } from "@/lib/validations";
import { useResetPasswordMutation } from "@/store/api/authApi";

export function ResetPasswordView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [resetPassword, { isLoading }] = useResetPasswordMutation();

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const parsed = resetPasswordSchema.safeParse({
      token,
      password,
      confirmPassword,
    });

    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message || "Check your inputs.");
      return;
    }

    try {
      const res = await resetPassword(parsed.data).unwrap();
      toast.success(res.message);
      router.replace("/login");
    } catch (err: unknown) {
      const msg =
        (err as { data?: { error?: string } })?.data?.error ||
        "Reset token is invalid or expired.";
      toast.error(msg);
    }
  }

  const passwordChecks = [
    { label: "At least 8 characters", ok: password.length >= 8 },
    { label: "Uppercase & lowercase", ok: /[A-Z]/.test(password) && /[a-z]/.test(password) },
    { label: "Contains a number", ok: /\d/.test(password) },
    { label: "Contains a symbol (!@#)", ok: /[^A-Za-z0-9]/.test(password) },
  ];

  return (
    <Card className="kcalio-card-enter rounded-3xl border-border/70 bg-card/95 shadow-xl shadow-emerald-950/5 backdrop-blur dark:shadow-black/30">
      <CardHeader className="items-center space-y-1.5 px-6 pt-2 text-center sm:px-8">
        <div className="mb-2 flex size-12 items-center justify-center rounded-2xl bg-lime-400/15 text-emerald-700 ring-1 ring-lime-500/25 dark:text-lime-300 mx-auto" aria-hidden="true">
          <LockKeyhole className="size-6" />
        </div>
        <CardTitle className="text-2xl font-bold tracking-tight text-foreground sm:text-[1.7rem]">
          Reset your password
        </CardTitle>
        <CardDescription>
          Choose a strong new password (minimum 8 characters) for your account.
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit} noValidate>
        <CardContent className="space-y-4 px-6 sm:px-8">
          {!token && (
            <div
              role="alert"
              className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-sm text-amber-700 dark:text-amber-300"
            >
              No reset token found in the URL. Please request a new reset link.
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="reset-new-password">New password</Label>
            <div className="relative">
              <KeyRound
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="reset-new-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                minLength={8}
                required
                aria-describedby="reset-password-hint"
                placeholder="At least 8 characters"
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
            <p id="reset-password-hint" className="text-xs text-muted-foreground">
              Minimum 8 characters with 1 uppercase, 1 lowercase, 1 number, and
              1 special character.
            </p>
            {password.length > 0 && (
              <ul className="grid grid-cols-1 gap-1 pt-1 text-xs min-[420px]:grid-cols-2">
                {passwordChecks.map((check) => (
                  <li
                    key={check.label}
                    className={
                      check.ok
                        ? "flex items-center gap-1.5 font-medium text-emerald-700 dark:text-lime-300"
                        : "flex items-center gap-1.5 text-muted-foreground"
                    }
                  >
                    <span
                      className={
                        check.ok
                          ? "flex size-4 shrink-0 items-center justify-center rounded-full bg-lime-400 text-emerald-950"
                          : "flex size-4 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground"
                      }
                      aria-hidden="true"
                    >
                      <Check className="size-3" />
                    </span>
                    {check.label}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="reset-confirm-password">Confirm new password</Label>
            <Input
              id="reset-confirm-password"
              name="confirmPassword"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              minLength={8}
              required
              placeholder="Re-enter your new password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
              }}
              className="h-11 rounded-xl bg-background/60"
            />
          </div>
        </CardContent>

        <CardFooter className="flex flex-col gap-2 border-t-0 bg-transparent px-6 pt-2 pb-2 sm:px-8">
          <Button
            type="submit"
            disabled={isLoading || !token}
            className="h-11 w-full rounded-xl bg-lime-400 font-semibold text-emerald-950 shadow-md shadow-lime-500/25 transition hover:bg-lime-300 focus-visible:ring-2 focus-visible:ring-lime-500 focus-visible:ring-offset-2 dark:shadow-lime-400/10"
          >
            {isLoading ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                Updating password...
              </>
            ) : (
              <>
                Update Password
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
    </Card>
  );
}
