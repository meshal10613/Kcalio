"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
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
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [registerUser, { isLoading }] = useRegisterMutation();
  const { data: siteSettingsData } = useGetPublicSiteSettingsQuery();
  const registrationEnabled =
    siteSettingsData?.settings?.registrationEnabled ?? true;

  if (!registrationEnabled) {
    return (
      <Card className="border-border/70 bg-card/95 shadow-lg backdrop-blur-xs">
        <CardHeader className="space-y-1.5">
          <CardTitle className="text-2xl font-bold tracking-tight">
            Registration Closed
          </CardTitle>
          <CardDescription>
            New account registration is currently disabled by the site administrator.
          </CardDescription>
        </CardHeader>
        <CardFooter>
          <Button asChild variant="outline" className="w-full gap-2">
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
    setFormError(null);

    const parsed = registerSchema.safeParse({
      name,
      email,
      password,
      confirmPassword,
    });

    if (!parsed.success) {
      setFormError(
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
      setFormError(message);
      toast.error(message);
    }
  }

  return (
    <Card className="border-border/70 bg-card/95 shadow-lg backdrop-blur-xs">
      <CardHeader className="space-y-1.5">
        <CardTitle className="text-2xl font-bold tracking-tight">
          Create your Kcalio account
        </CardTitle>
        <CardDescription>
          Register to receive a 6-digit OTP verification code by email.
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
                  if (formError) setFormError(null);
                }}
                aria-invalid={formError ? "true" : "false"}
                className="h-10 pl-9"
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
                  if (formError) setFormError(null);
                }}
                aria-invalid={formError ? "true" : "false"}
                className="h-10 pl-9"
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
                className="absolute top-1/2 right-2.5 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground"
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
          </div>

          <div className="space-y-2">
            <Label htmlFor="register-confirm-password">Confirm Password</Label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="register-confirm-password"
                name="confirmPassword"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                placeholder="Repeat password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (formError) setFormError(null);
                }}
                aria-invalid={formError ? "true" : "false"}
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
                Sending Verification OTP...
              </>
            ) : (
              "Create Account & Send OTP"
            )}
          </Button>

          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Already have an account? Sign in
          </Link>
        </CardFooter>
      </form>
    </Card>
  );
}
