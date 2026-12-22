"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, ShieldAlert } from "lucide-react";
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
import { changePasswordSchema } from "@/lib/validations";
import { useChangePasswordMutation, useLogoutMutation } from "@/store/api/authApi";

export function ChangePasswordView() {
  const router = useRouter();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [changePassword, { isLoading }] = useChangePasswordMutation();
  const [logout, { isLoading: isLoggingOut }] = useLogoutMutation();

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);

    const parsed = changePasswordSchema.safeParse({
      newPassword,
      confirmPassword,
    });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message || "Check your password fields.");
      return;
    }

    try {
      const res = await changePassword(parsed.data).unwrap();
      toast.success(res.message);
      router.replace("/dashboard");
      router.refresh();
    } catch (err: unknown) {
      const msg =
        (err as { data?: { error?: string } })?.data?.error ||
        "Could not update password.";
      setErrorMsg(msg);
      toast.error(msg);
    }
  }

  async function handleSignOut() {
    await logout();
    router.replace("/login");
    router.refresh();
  }

  return (
    <Card className="border-border/70 bg-card/95 shadow-lg backdrop-blur-xs">
      <CardHeader className="space-y-1.5">
        <div className="mb-1 inline-flex w-fit items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-300">
          <ShieldAlert className="size-3.5" aria-hidden="true" />
          Password update required
        </div>
        <CardTitle className="text-2xl font-bold tracking-tight">
          Set a new password
        </CardTitle>
        <CardDescription>
          Update your password before accessing your nutrition dashboard.
        </CardDescription>
      </CardHeader>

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
            <Label htmlFor="change-new-password">New password</Label>
            <div className="relative">
              <Input
                id="change-new-password"
                name="newPassword"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                minLength={8}
                required
                aria-describedby="change-password-hint"
                placeholder="Minimum 8 characters"
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                aria-invalid={errorMsg ? "true" : "false"}
                className="h-10 pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-pressed={showPassword}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute top-1/2 right-2.5 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
              >
                {showPassword ? (
                  <EyeOff className="size-4" aria-hidden="true" />
                ) : (
                  <Eye className="size-4" aria-hidden="true" />
                )}
              </button>
            </div>
            <p id="change-password-hint" className="text-xs text-muted-foreground">
              Minimum 8 characters with 1 uppercase, 1 lowercase, 1 number, and
              1 special character.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="change-confirm-password">Confirm new password</Label>
            <Input
              id="change-confirm-password"
              name="confirmPassword"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              minLength={8}
              required
              placeholder="Re-enter your new password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              aria-invalid={errorMsg ? "true" : "false"}
              className="h-10"
            />
          </div>
        </CardContent>

        <CardFooter className="flex flex-col gap-2.5 pt-2">
          <Button
            type="submit"
            disabled={isLoading}
            className="h-10 w-full font-medium"
          >
            {isLoading ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                Saving password...
              </>
            ) : (
              "Save Password & Continue"
            )}
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={isLoggingOut}
            onClick={handleSignOut}
            className="h-9 w-full text-muted-foreground"
          >
            Sign out instead
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
