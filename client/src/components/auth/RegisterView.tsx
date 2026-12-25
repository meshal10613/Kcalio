"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sprout,
  User,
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
import { registerSchema } from "@/lib/validations";
import { useRegisterMutation } from "@/store/api/authApi";
import { useGetPublicSiteSettingsQuery } from "@/store/api/settingsApi";

export function RegisterView() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [registerUser, { isLoading }] = useRegisterMutation();
  const { data: siteSettingsData } = useGetPublicSiteSettingsQuery();
  const registrationEnabled =
    siteSettingsData?.settings?.registrationEnabled ?? true;

  if (!registrationEnabled) {
    return (
      <Card className="kcalio-card-enter rounded-3xl border-border/70 bg-card/95 shadow-xl shadow-emerald-950/5 backdrop-blur dark:shadow-black/30">
        <CardHeader className="space-y-1.5 px-6 pt-2 sm:px-8">
          <div className="mb-2 flex size-12 items-center justify-center rounded-2xl bg-lime-400/15 text-emerald-700 ring-1 ring-lime-500/25 dark:text-lime-300" aria-hidden="true">
            <ShieldCheck className="size-6" />
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight text-foreground sm:text-[1.7rem]">
            Registration Closed
          </CardTitle>
          <CardDescription>
            New account registration is currently disabled by the site administrator.
          </CardDescription>
        </CardHeader>
        <CardFooter className="border-t-0 bg-transparent px-6 pb-2 sm:px-8">
          <Button asChild variant="outline" className="h-11 w-full gap-2 rounded-xl">
            <Link href="/login">
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back to Sign In
            </Link>
          </Button>
        </CardFooter>
      </Card>
    );
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const parsed = registerSchema.safeParse({
      name,
      email,
      password,
    });

    if (!parsed.success) {
      toast.error(
        parsed.error.issues[0]?.message || "Please check your registration details.",
      );
      return;
    }

    try {
      const res = await registerUser(parsed.data).unwrap();
      if (
        process.env.NODE_ENV !== "production" &&
        res.devPreviewOtp &&
        typeof window !== "undefined"
      ) {
        sessionStorage.setItem(
          `kcalio_dev_otp:${res.email.toLowerCase()}`,
          res.devPreviewOtp,
        );
      }
      toast.success(res.message);
      router.push(`/verify-otp?email=${encodeURIComponent(res.email)}`);
    } catch (err: unknown) {
      const message =
        (err as { data?: { error?: string } })?.data?.error ||
        "Could not create account. Please try again.";
      toast.error(message);
    }
  }

  const passwordChecks = [
    { label: "At least 8 characters", ok: password.length >= 8 },
    { label: "Uppercase & lowercase", ok: /[A-Z]/.test(password) && /[a-z]/.test(password) },
    { label: "Contains a number", ok: /\d/.test(password) },
    { label: "Contains a symbol (!@#)", ok: /[^A-Za-z0-9]/.test(password) },
  ];
  const passwordScore = passwordChecks.filter((check) => check.ok).length;

  return (
    <Card className="kcalio-card-enter rounded-3xl border-border/70 bg-card/95 shadow-xl shadow-emerald-950/5 backdrop-blur dark:shadow-black/30">
      <CardHeader className="space-y-1.5 px-6 pt-2 sm:px-8">
        <div className="mb-2 flex size-12 items-center justify-center rounded-2xl bg-lime-400/15 text-emerald-700 ring-1 ring-lime-500/25 dark:text-lime-300" aria-hidden="true">
          <Sprout className="size-6" />
        </div>
        <CardTitle className="text-2xl font-bold tracking-tight text-foreground sm:text-[1.7rem]">
          Create your Kcalio account
        </CardTitle>
        <CardDescription>
          Register to receive a 6-digit OTP verification code by email.
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit} noValidate>
        <CardContent className="space-y-4 px-6 sm:px-8">
          <div className="space-y-2">
            <Label htmlFor="register-name">Full Name</Label>
            <div className="relative">
              <User
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="register-name"
                name="name"
                type="text"
                autoComplete="name"
                required
                placeholder="Nadia Rahman"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                }}
                className="h-11 rounded-xl bg-background/60 pl-9"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="register-email">Email address</Label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="register-email"
                name="email"
                type="email"
                autoComplete="email"
                spellCheck={false}
                autoCapitalize="none"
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
            <Label htmlFor="register-password">Password</Label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="register-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                minLength={8}
                required
                aria-describedby="register-password-hint"
                placeholder="Min 8 chars, upper, lower, number, symbol"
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
            <p
              id="register-password-hint"
              className="text-xs text-muted-foreground"
            >
              Minimum 8 characters with 1 uppercase, 1 lowercase, 1 number, and
              1 special character.
            </p>
            {password.length > 0 && (
              <div className="space-y-2 pt-1">
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  {passwordChecks.map((check, index) => (
                    <span
                      key={check.label}
                      className={
                        index < passwordScore
                          ? "h-1.5 flex-1 rounded-full bg-lime-500 transition-colors"
                          : "h-1.5 flex-1 rounded-full bg-muted transition-colors"
                      }
                    />
                  ))}
                  <span className="ml-1 text-xs font-semibold text-emerald-700 dark:text-lime-300">
                    {passwordScore <= 1
                      ? "Weak"
                      : passwordScore === 2
                        ? "Fair"
                        : passwordScore === 3
                          ? "Good"
                          : "Strong"}
                  </span>
                </div>
                <ul className="grid grid-cols-1 gap-1 text-xs min-[420px]:grid-cols-2">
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
              </div>
            )}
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
                Sending Verification OTP...
              </>
            ) : (
              <>
                Create Account &amp; Send OTP
                <ArrowRight className="size-4" aria-hidden="true" />
              </>
            )}
          </Button>

          <Link
            href="/login"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Already have an account? Sign in
          </Link>
        </CardFooter>
      </form>
    </Card>
  );
}
