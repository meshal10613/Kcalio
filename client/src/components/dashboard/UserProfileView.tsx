"use client";

import { useState, type FormEvent } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  AtSign,
  BookmarkPlus,
  CalendarDays,
  Copy,
  ExternalLink,
  KeyRound,
  Laptop,
  Loader2,
  LogOut,
  Monitor,
  Moon,
  Phone,
  RefreshCw,
  Ruler,
  Save,
  Scale,
  Share2,
  Sparkles,
  Sun,
  Target,
  User as UserIcon,
} from "lucide-react";
import { toast } from "sonner";
import { AvatarPicker } from "@/components/AvatarPicker";
import { UserAvatar } from "@/components/UserAvatar";
import { Skeleton } from "@/components/ui/skeleton";

const PhoneNumberField = dynamic(
  () =>
    import("@/components/PhoneNumberField").then((m) => m.PhoneNumberField),
  { ssr: false, loading: () => <Skeleton className="h-10 w-full rounded-md" /> }
);

const BadgesPanel = dynamic(
  () =>
    import("@/components/dashboard/BadgesPanel").then((m) => m.BadgesPanel),
  { ssr: false, loading: () => <Skeleton className="h-44 w-full rounded-2xl" /> }
);
import { Badge } from "@/components/ui/badge";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  getDefaultAvatarIdForGender,
  isAvatarValidForGender,
} from "@/lib/avatars";
import {
  calculateAgeFromDateString,
  calculateBmi,
  calculateBmr,
  cn,
} from "@/lib/utils";
import {
  changePasswordVoluntarySchema,
  updateProfileSchema,
} from "@/lib/validations";
import { useAppSelector } from "@/store";
import {
  useChangePasswordVoluntaryMutation,
  useGetMySessionsQuery,
  useRevokeMySessionMutation,
  useUpdateProfileMutation,
} from "@/store/api/authApi";
import { useGetFoodsQuery } from "@/store/api/mealsApi";
import { useTheme } from "next-themes";
import { StatusBadge } from "@/components/ui/status-badge";
import { useTranslation } from "@/i18n/I18nProvider";
import {
  ActivityLevel,
  DietaryPreference,
  FitnessGoal,
  Gender,
  Role,
  ThemePreference,
  UserStatus,
} from "@/types/enum";
import type { UserProfile } from "@/types/user";

const CALORIE_GOAL_PRESETS = [
  { label: "Fat Loss (1,600)", value: 1600 },
  { label: "Balanced (2,000)", value: 2000 },
  { label: "Active (2,400)", value: 2400 },
  { label: "Surplus (2,800)", value: 2800 },
];

const TIMEZONE_OPTIONS = [
  "Asia/Dhaka",
  "UTC",
  "Asia/Kolkata",
  "Asia/Singapore",
  "Asia/Dubai",
  "Europe/London",
  "America/New_York",
  "America/Los_Angeles",
];

function ProfileEditorForm({ user }: { user: UserProfile }) {
  const isAdmin = user.role === Role.ADMIN;
  const { theme, setTheme } = useTheme();
  const { t } = useTranslation();
  const [name, setName] = useState(user.name);
  const [username, setUsername] = useState(
    isAdmin ? (user.username ?? "Kcalio") : (user.username ?? "")
  );
  const [isProfilePublic, setIsProfilePublic] = useState(
    isAdmin ? false : Boolean(user.isProfilePublic ?? true)
  );
  const [timezone, setTimezone] = useState(user.timezone || "Asia/Dhaka");
  const [dailyCalorieGoal, setDailyCalorieGoal] = useState<number>(
    user.dailyCalorieGoal ?? 2000
  );
  const [fitnessGoal, setFitnessGoal] = useState<FitnessGoal>(
    user.fitnessGoal ?? FitnessGoal.MAINTAIN_WEIGHT
  );
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(
    user.activityLevel ?? ActivityLevel.MODERATE
  );
  const [dietaryPreference, setDietaryPreference] = useState<DietaryPreference>(
    user.dietaryPreference ?? DietaryPreference.BALANCED
  );
  const [targetWeightInput, setTargetWeightInput] = useState(
    user.targetWeight !== null && user.targetWeight !== undefined
      ? String(user.targetWeight)
      : ""
  );
  const themePreference =
    theme === ThemePreference.DARK || theme === ThemePreference.SYSTEM
      ? theme
      : ThemePreference.LIGHT;
  const [autoCalculateCalories, setAutoCalculateCalories] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState(user.phoneNumber ?? "");
  const [dateOfBirth, setDateOfBirth] = useState(user.dateOfBirth ?? "");
  const [gender, setGender] = useState<Gender | "">(user.gender ?? "");
  const [avatar, setAvatar] = useState<string | null>(user.avatar ?? null);
  const [heightInput, setHeightInput] = useState(
    user.height !== null && user.height !== undefined
      ? String(user.height)
      : "",
  );
  const [weightInput, setWeightInput] = useState(
    user.weight !== null && user.weight !== undefined
      ? String(user.weight)
      : "",
  );
  const [updateProfile, { isLoading }] = useUpdateProfileMutation();

  const computedAge = calculateAgeFromDateString(dateOfBirth);

  const parsedHeightNum = Number(heightInput);
  const parsedWeightNum = Number(weightInput);
  const bmi = calculateBmi(
    weightInput.trim() !== "" && Number.isFinite(parsedWeightNum)
      ? parsedWeightNum
      : null,
    heightInput.trim() !== "" && Number.isFinite(parsedHeightNum)
      ? parsedHeightNum
      : null,
  );
  const bmr = calculateBmr({
    weightKg:
      weightInput.trim() !== "" && Number.isFinite(parsedWeightNum)
        ? parsedWeightNum
        : null,
    heightCm:
      heightInput.trim() !== "" && Number.isFinite(parsedHeightNum)
        ? parsedHeightNum
        : null,
    age: computedAge,
    gender: gender || null,
  });

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const normalizedGender = gender === "" ? null : gender;
    const normalizedAvatar =
      normalizedGender && isAvatarValidForGender(avatar, normalizedGender)
        ? avatar
        : null;

    const parsed = updateProfileSchema.safeParse({
      name,
      username: isAdmin
        ? "Kcalio"
        : username.trim() === ""
          ? null
          : username.trim(),
      isProfilePublic: isAdmin ? false : isProfilePublic,
      timezone,
      phoneNumber,
      ...(isAdmin
        ? {}
        : {
            dailyCalorieGoal,
            dateOfBirth,
            gender: normalizedGender,
            avatar: normalizedAvatar,
            height: heightInput.trim() === "" ? null : heightInput.trim(),
            weight: weightInput.trim() === "" ? null : weightInput.trim(),
            fitnessGoal,
            activityLevel,
            dietaryPreference,
            targetWeight:
              targetWeightInput.trim() === "" ? null : targetWeightInput.trim(),
            autoCalculateCalories,
          }),
    });

    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message || "Invalid profile details.";
      toast.error(msg);
      return;
    }

    try {
      const res = await updateProfile(parsed.data).unwrap();
      if (res.user.dailyCalorieGoal !== null) {
        setDailyCalorieGoal(res.user.dailyCalorieGoal);
      }
      toast.success("Profile updated!");
    } catch (err: unknown) {
      const msg =
        (err as { data?: { error?: string } })?.data?.error ||
        "Failed to update profile.";
      toast.error(msg);
    }
  }

  return (
    <Card className="kcalio-card-enter min-w-0 overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
      <CardHeader className="bg-gradient-to-r from-accent/70 via-card to-lime-400/15 pb-5 dark:from-lime-400/10 dark:via-card dark:to-card">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 flex-wrap items-center gap-4">
            <span className="kcalio-lime-glow shrink-0 rounded-[1.4rem] ring-4 ring-lime-400/70 ring-offset-2 ring-offset-card">
              <UserAvatar
                id={user.id}
                role={user.role}
                name={name}
                gender={gender === "" ? null : gender}
                avatar={avatar}
                size="lg"
                rounded="2xl"
              />
            </span>
            <div>
              <CardTitle className="flex flex-wrap items-center gap-2 text-2xl font-extrabold tracking-tight text-foreground">
                {t("profile.title")}
                <StatusBadge
                  tone={user.role === Role.ADMIN ? "special" : "info"}
                  label={user.role}
                  className="text-[10px]"
                />
                <StatusBadge
                  tone={
                    user.status === UserStatus.ACTIVE
                      ? "success"
                      : user.status === UserStatus.PENDING
                        ? "warning"
                        : "danger"
                  }
                  label={t(`status.${user.status}`)}
                  className="text-[10px]"
                />
                {computedAge !== null && (
                  <Badge variant="outline" className="text-[11px] font-mono">
                    {computedAge} yrs
                  </Badge>
                )}
              </CardTitle>
              <CardDescription className="mt-0.5 break-all">{user.email}</CardDescription>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(bmi !== null || bmr !== null) && (
              <div className="flex items-center gap-4 rounded-2xl border border-border bg-card/80 px-4 py-2.5 text-right shadow-sm">
                {bmi !== null && (
                  <div>
                    <p className="text-[11px] text-muted-foreground">BMI</p>
                    <p className="font-mono text-sm font-bold text-foreground">
                      {bmi}
                    </p>
                  </div>
                )}
                {bmr !== null && (
                  <div>
                    <p className="text-[11px] text-muted-foreground">BMR</p>
                    <p className="font-mono text-sm font-bold text-foreground">
                      {bmr.toLocaleString("en-US")} kcal
                    </p>
                  </div>
                )}
              </div>
            )}
            {!isAdmin && (
              <Button asChild type="button" size="sm" variant="outline" className="min-h-11 rounded-xl px-4 font-semibold">
                <Link href="/onboarding" className="gap-1.5">
                  <Sparkles className="size-3.5 text-emerald-600 dark:text-lime-300" aria-hidden="true" />
                  Calorie &amp; BMI Wizard
                </Link>
              </Button>
            )}
          </div>
        </div>
      </CardHeader>

      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-5">
          {!isAdmin && (
            <fieldset className="min-w-0 rounded-3xl border border-lime-400/50 bg-lime-400/10 p-4 dark:bg-lime-400/5 sm:p-5">
              <legend className="sr-only">Theme (Saved locally)</legend>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-base font-bold text-foreground" aria-hidden="true">
                    Theme (Saved locally)
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t("theme.light")} · {t("theme.dark")} · {t("theme.system")}
                  </p>
                </div>
                <div
                  id="profile-theme"
                  role="group"
                  aria-label="Theme (Saved locally)"
                  className="grid w-full grid-cols-3 gap-1 rounded-2xl border border-border bg-card p-1 shadow-sm sm:w-auto sm:min-w-80"
                >
                  {[
                    { value: ThemePreference.LIGHT, label: t("theme.light"), Icon: Sun },
                    { value: ThemePreference.DARK, label: t("theme.dark"), Icon: Moon },
                    { value: ThemePreference.SYSTEM, label: t("theme.system"), Icon: Monitor },
                  ].map(({ value, label, Icon }) => {
                    const selected = themePreference === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setTheme(value)}
                        className={cn(
                          "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold whitespace-nowrap transition-all focus-visible:ring-2 focus-visible:ring-lime-400 focus-visible:outline-none",
                          selected
                            ? "kcalio-lime-glow bg-lime-400 text-emerald-950 shadow-sm"
                            : "text-muted-foreground hover:bg-accent hover:text-foreground"
                        )}
                      >
                        <Icon className="size-4 shrink-0" aria-hidden="true" />
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </fieldset>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="profile-name">Display Name</Label>
              <Input
                id="profile-name"
                required
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-11 rounded-xl bg-background"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-username" className="flex items-center gap-1.5">
                <AtSign className="size-3.5 text-emerald-600 dark:text-lime-300" aria-hidden="true" />
                Username
              </Label>
              <Input
                id="profile-username"
                value={username}
                disabled={isAdmin}
                onChange={(e) => setUsername(e.target.value.replace(/\s+/g, ""))}
                placeholder="e.g. Nadia_Fit99!"
                className="h-11 rounded-xl bg-background font-mono"
              />
              <p className="text-[11px] text-muted-foreground">
                {isAdmin
                  ? "Admin username is always Kcalio."
                  : "Letters, numbers & special chars allowed; no spaces."}
              </p>
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="profile-phone"
                className="flex items-center gap-1.5"
              >
                <Phone className="size-3.5 text-emerald-600 dark:text-lime-300" aria-hidden="true" />
                Phone Number
              </Label>
              <PhoneNumberField
                id="profile-phone"
                value={phoneNumber}
                onChange={setPhoneNumber}
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label
                  htmlFor="profile-dob"
                  className="flex items-center gap-1.5"
                >
                  <CalendarDays
                    className="size-3.5 text-emerald-600 dark:text-lime-300"
                    aria-hidden="true"
                  />
                  Date of Birth
                </Label>
                <span className="font-mono text-xs text-muted-foreground">
                  {computedAge !== null
                    ? `Age: ${computedAge}`
                    : "Age auto-calculated"}
                </span>
              </div>
              <Input
                id="profile-dob"
                type="date"
                autoComplete="bday"
                min="1900-01-01"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="h-11 rounded-xl bg-background font-mono"
              />
            </div>

            {!isAdmin && (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="profile-timezone">Timezone</Label>
                  <Select value={timezone} onValueChange={setTimezone}>
                    <SelectTrigger id="profile-timezone" className="min-h-11 w-full rounded-xl bg-background">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TIMEZONE_OPTIONS.map((tz) => (
                        <SelectItem key={tz} value={tz}>
                          {tz}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <fieldset className="space-y-1.5">
              <legend className="text-sm leading-none font-medium">
                Gender
              </legend>
              <div className="grid grid-cols-3 gap-2 pt-0.5">
                {[
                  { label: "Man", value: Gender.MAN },
                  { label: "Woman", value: Gender.WOMAN },
                  { label: "Unset", value: "" as const },
                ].map((option) => {
                  const selected = gender === option.value;
                  return (
                    <label
                      key={option.label}
                      className={cn(
                        "flex min-h-11 cursor-pointer items-center justify-center rounded-xl border px-2 text-sm font-semibold transition-all focus-within:ring-2 focus-within:ring-lime-400",
                        selected
                          ? "kcalio-lime-glow border-lime-400 bg-lime-400 text-emerald-950 shadow-sm"
                          : "border-border bg-background text-foreground hover:border-lime-400/60 hover:bg-accent/60",
                      )}
                    >
                      <input
                        type="radio"
                        name="profile-gender"
                        value={option.value}
                        checked={selected}
                        onChange={() => {
                          setGender(option.value);
                          if (option.value === "") {
                            setAvatar(null);
                          } else if (!isAvatarValidForGender(avatar, option.value)) {
                            setAvatar(getDefaultAvatarIdForGender(option.value));
                          }
                        }}
                        className="sr-only"
                      />
                      {option.label}
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div className="space-y-1.5">
              <Label
                htmlFor="profile-height"
                className="flex items-center gap-1.5"
              >
                <Ruler className="size-3.5 text-emerald-600 dark:text-lime-300" aria-hidden="true" />
                Height (cm)
              </Label>
              <Input
                id="profile-height"
                type="number"
                min={50}
                max={260}
                step="0.5"
                placeholder="e.g. 172"
                value={heightInput}
                onChange={(e) => setHeightInput(e.target.value)}
                className="h-11 rounded-xl bg-background font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="profile-weight"
                className="flex items-center gap-1.5"
              >
                <Scale className="size-3.5 text-emerald-600 dark:text-lime-300" aria-hidden="true" />
                Weight (kg)
              </Label>
              <Input
                id="profile-weight"
                type="number"
                min={20}
                max={400}
                step="0.5"
                placeholder="e.g. 68"
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                className="h-11 rounded-xl bg-background font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-fitness-goal">Fitness Goal</Label>
              <Select
                value={fitnessGoal}
                onValueChange={(val) => {
                  setFitnessGoal(val as FitnessGoal);
                  setAutoCalculateCalories(true);
                }}
              >
                <SelectTrigger id="profile-fitness-goal" className="min-h-11 w-full rounded-xl bg-background">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={FitnessGoal.LOSE_WEIGHT}>{t("goal.LOSE_WEIGHT")}</SelectItem>
                  <SelectItem value={FitnessGoal.GAIN_WEIGHT}>{t("goal.GAIN_WEIGHT")}</SelectItem>
                  <SelectItem value={FitnessGoal.GAIN_MUSCLE}>{t("goal.GAIN_MUSCLE")}</SelectItem>
                  <SelectItem value={FitnessGoal.BODY_RECOMPOSITION}>{t("goal.BODY_RECOMPOSITION")}</SelectItem>
                  <SelectItem value={FitnessGoal.MAINTAIN_WEIGHT}>{t("goal.MAINTAIN_WEIGHT")}</SelectItem>
                  <SelectItem value={FitnessGoal.IMPROVE_FITNESS}>{t("goal.IMPROVE_FITNESS")}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-target-weight">Target Weight (kg)</Label>
              <Input
                id="profile-target-weight"
                type="number"
                min={20}
                max={400}
                step="0.5"
                placeholder="e.g. 65"
                value={targetWeightInput}
                onChange={(e) => setTargetWeightInput(e.target.value)}
                className="h-11 rounded-xl bg-background font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-activity">Activity Level</Label>
              <Select
                value={activityLevel}
                onValueChange={(val) => {
                  setActivityLevel(val as ActivityLevel);
                  setAutoCalculateCalories(true);
                }}
              >
                <SelectTrigger id="profile-activity" className="min-h-11 w-full rounded-xl bg-background">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ActivityLevel.SEDENTARY}>{t("activity.SEDENTARY")}</SelectItem>
                  <SelectItem value={ActivityLevel.LIGHT}>{t("activity.LIGHT")}</SelectItem>
                  <SelectItem value={ActivityLevel.MODERATE}>{t("activity.MODERATE")}</SelectItem>
                  <SelectItem value={ActivityLevel.ACTIVE}>{t("activity.ACTIVE")}</SelectItem>
                  <SelectItem value={ActivityLevel.VERY_ACTIVE}>{t("activity.VERY_ACTIVE")}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-dietary">Dietary Preference</Label>
              <Select
                value={dietaryPreference}
                onValueChange={(val) => setDietaryPreference(val as DietaryPreference)}
              >
                <SelectTrigger id="profile-dietary" className="min-h-11 w-full rounded-xl bg-background">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={DietaryPreference.BALANCED}>{t("dietary.BALANCED")}</SelectItem>
                  <SelectItem value={DietaryPreference.HIGH_PROTEIN}>{t("dietary.HIGH_PROTEIN")}</SelectItem>
                  <SelectItem value={DietaryPreference.LOW_CARB}>{t("dietary.LOW_CARB")}</SelectItem>
                  <SelectItem value={DietaryPreference.VEGETARIAN}>{t("dietary.VEGETARIAN")}</SelectItem>
                  <SelectItem value={DietaryPreference.HALAL_TRADITIONAL}>{t("dietary.HALAL_TRADITIONAL")}</SelectItem>
                </SelectContent>
              </Select>
            </div>

              </>
            )}
          </div>

          {!isAdmin && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-border bg-accent/40 px-4 py-4 dark:bg-card sm:px-5">
              <div>
                <p className="text-sm font-medium text-foreground">
                  Public Profile Sharing
                </p>
                <p className="text-xs text-muted-foreground">
                  Allow anyone with your /u/{username || "username"} link to view your streaks and badges.
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant={isProfilePublic ? "default" : "outline"}
                aria-pressed={isProfilePublic}
                onClick={() => setIsProfilePublic((prev) => !prev)}
                className={cn(
                  "min-h-11 rounded-full px-5 font-bold",
                  isProfilePublic &&
                    "kcalio-lime-glow bg-lime-400 text-emerald-950 hover:bg-lime-300"
                )}
              >
                {isProfilePublic ? "Public (Enabled)" : "Private (Hidden)"}
              </Button>
            </div>
          )}

          {isAdmin ? (
            <div className="rounded-3xl border border-border bg-accent/40 p-4 text-xs break-words text-muted-foreground dark:bg-card sm:p-5">
              Administrator profile avatar is fixed to <code className="font-mono">/l.webp</code> and cannot be shared publicly.
            </div>
          ) : (
            <div className="min-w-0 overflow-x-auto rounded-3xl border border-border bg-accent/40 p-4 dark:bg-card sm:p-5">
              <AvatarPicker
                gender={gender}
                selectedAvatar={avatar}
                onSelect={setAvatar}
              />
            </div>
          )}

          {!isAdmin && (
            <div className="space-y-3 rounded-3xl border border-lime-400/40 bg-lime-400/10 p-4 dark:bg-lime-400/5 sm:p-5">
              <div className="flex items-center justify-between">
                <Label
                  htmlFor="profile-goal"
                  className="flex items-center gap-1.5"
                >
                  <Target className="size-4 text-emerald-600 dark:text-lime-300" aria-hidden="true" />
                  Daily Calorie Goal (kcal)
                </Label>
                <span className="rounded-full bg-lime-400 px-3 py-1 font-mono text-sm font-bold text-emerald-950">
                  {dailyCalorieGoal.toLocaleString("en-US")} kcal
                </span>
              </div>

              <Input
                id="profile-goal"
                type="number"
                min={800}
                max={8000}
                step={50}
                required
                value={dailyCalorieGoal}
                onChange={(e) =>
                  setDailyCalorieGoal(Math.max(800, Number(e.target.value) || 0))
                }
                className="h-11 rounded-xl bg-background font-mono"
              />

              <div className="flex flex-wrap gap-2 pt-1">
                {CALORIE_GOAL_PRESETS.map((preset) => (
                  <Button
                    key={preset.value}
                    type="button"
                    size="xs"
                    variant={
                      dailyCalorieGoal === preset.value ? "default" : "outline"
                    }
                    aria-pressed={dailyCalorieGoal === preset.value}
                    onClick={() => setDailyCalorieGoal(preset.value)}
                    className={cn(
                      "min-h-10 rounded-full px-4 text-xs font-semibold",
                      dailyCalorieGoal === preset.value &&
                        "kcalio-lime-glow bg-lime-400 text-emerald-950 hover:bg-lime-300"
                    )}
                  >
                    {preset.label}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </CardContent>

        <CardFooter className="border-t border-border pt-4">
          <Button type="submit" disabled={isLoading} className="kcalio-lime-glow min-h-12 w-full gap-2 rounded-2xl bg-lime-400 px-6 text-base font-bold text-emerald-950 hover:bg-lime-300 sm:w-auto">
            {isLoading ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="size-4" aria-hidden="true" />
            )}
            Save Profile Settings
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}

export function UserProfileView() {
  const user = useAppSelector((state) => state.user.user);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlTab = searchParams.get("_tab");
  const activeTab =
    urlTab === "password" || urlTab === "sessions" ? urlTab : "info";

  function handleTabChange(nextTab: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("_tab", nextTab);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  const { data: foodsData } = useGetFoodsQuery();
  const [changePasswordVoluntary, { isLoading: isChangingPassword }] =
    useChangePasswordVoluntaryMutation();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  async function handlePasswordSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = changePasswordVoluntarySchema.safeParse({
      currentPassword,
      newPassword,
      confirmPassword,
    });

    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message || "Check password fields.");
      return;
    }

    try {
      const res = await changePasswordVoluntary(parsed.data).unwrap();
      toast.success(res.message);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: unknown) {
      const msg =
        (err as { data?: { error?: string } })?.data?.error ||
        "Could not update password.";
      toast.error(msg);
    }
  }

  return (
    <div className="kcalio-page-enter mx-auto w-full max-w-[1600px] min-w-0 space-y-4 sm:space-y-6">
      <div>
        <p className="text-xs font-bold tracking-widest text-emerald-600 uppercase dark:text-lime-300">
          Account &amp; Nutrition Preferences
        </p>
        <h1 className="mt-1 flex flex-wrap items-center gap-2.5 text-3xl font-extrabold tracking-tight text-balance text-foreground sm:text-4xl">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-lime-400/25 text-emerald-700 dark:bg-lime-400/15 dark:text-lime-300"><UserIcon className="size-6" aria-hidden="true" /></span>
          Profile &amp; Settings
        </h1>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={handleTabChange}
        className="space-y-6"
      >
        <TabsList className="kcalio-no-scrollbar min-h-13 max-w-full justify-start overflow-x-auto rounded-2xl border border-border bg-accent/70 p-1 dark:bg-card">
          <TabsTrigger value="info" className="min-h-11 flex-none rounded-xl px-4 font-semibold whitespace-nowrap data-active:bg-lime-400 data-active:text-emerald-950 data-active:shadow-sm dark:data-active:bg-lime-400 dark:data-active:text-emerald-950 sm:px-5">User Info</TabsTrigger>
          <TabsTrigger value="password" className="min-h-11 flex-none rounded-xl px-4 font-semibold whitespace-nowrap data-active:bg-lime-400 data-active:text-emerald-950 data-active:shadow-sm dark:data-active:bg-lime-400 dark:data-active:text-emerald-950 sm:px-5">Password Change</TabsTrigger>
          <TabsTrigger value="sessions" className="min-h-11 flex-none rounded-xl px-4 font-semibold whitespace-nowrap data-active:bg-lime-400 data-active:text-emerald-950 data-active:shadow-sm dark:data-active:bg-lime-400 dark:data-active:text-emerald-950 sm:px-5">Sessions</TabsTrigger>
        </TabsList>

        <TabsContent value="info" className="mt-0 min-w-0 space-y-4 sm:space-y-6">
          {user && (
            <ProfileEditorForm
              key={`${user.id}-${user.updatedAt ?? ""}`}
              user={user}
            />
          )}

          {user && user.role !== Role.ADMIN && (
            <>
              <Card className="kcalio-card-enter min-w-0 rounded-3xl border border-border bg-card shadow-sm" style={{ animationDelay: "60ms" }}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg font-bold text-foreground">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-lime-400/25 text-emerald-700 dark:bg-lime-400/15 dark:text-lime-300"><Share2 className="size-4.5" aria-hidden="true" /></span>
                    Share Public Profile
                  </CardTitle>
                  <CardDescription>
                    Anyone with your link can view your streaks, milestone badges, and fitness summary.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap items-center justify-between gap-3">
                  {user.username ? (
                    <>
                      <code className="max-w-full rounded-xl border border-border bg-accent/60 px-3 py-2 font-mono text-xs break-all text-foreground dark:bg-card">
                        /u/{user.username}
                      </code>
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="min-h-11 gap-1.5 rounded-xl px-4 font-semibold"
                          onClick={() => {
                            const url = `${window.location.origin}/u/${encodeURIComponent(user.username!)}`;
                            void navigator.clipboard?.writeText(url);
                            toast.success("Public profile link copied!");
                          }}
                        >
                          <Copy className="size-3.5" aria-hidden="true" />
                          Copy Link
                        </Button>
                        <Button asChild size="sm" className="kcalio-lime-glow min-h-11 gap-1.5 rounded-xl bg-lime-400 px-4 font-bold text-emerald-950 hover:bg-lime-300">
                          <Link href={`/u/${encodeURIComponent(user.username)}`}>
                            <ExternalLink className="size-3.5" aria-hidden="true" />
                            View Public Profile
                          </Link>
                        </Button>
                      </div>
                    </>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Set a unique username above and save your profile to enable your shareable link.
                    </p>
                  )}
                </CardContent>
              </Card>

              <BadgesPanel badges={user.badges} />

              <Card className="kcalio-card-enter min-w-0 rounded-3xl border border-border bg-card shadow-sm" style={{ animationDelay: "120ms" }}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg font-bold text-foreground">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-lime-400/25 text-emerald-700 dark:bg-lime-400/15 dark:text-lime-300"><BookmarkPlus className="size-4.5" aria-hidden="true" /></span>
                    Verified Global Food Catalog
                  </CardTitle>
                  <CardDescription>
                    Browse admin-verified foods available in meal logging &amp; the
                    simulator. Need a new food? Request it from the Log Meal dialog.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="max-h-72 space-y-1.5 overflow-y-auto rounded-2xl border border-border bg-accent/30 p-2.5 dark:bg-card">
                    {(foodsData?.foods ?? []).map((food) => (
                      <div
                        key={food.id}
                        className="flex min-w-0 items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-xs transition-colors hover:bg-card dark:hover:bg-accent/40"
                      >
                        <div>
                          <p className="font-medium text-foreground">{food.name}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {food.category}
                          </p>
                        </div>
                        <Badge variant="outline" className="shrink-0 border-lime-400/50 bg-lime-400/15 font-mono text-[11px] font-bold text-emerald-700 dark:text-lime-300">
                          {food.kcalPer100g} kcal/100g
                        </Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>

        <TabsContent value="password" className="mt-0">
          <Card className="kcalio-card-enter min-w-0 rounded-3xl border border-border bg-card shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg font-bold text-foreground sm:text-xl">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-lime-400/25 text-emerald-700 dark:bg-lime-400/15 dark:text-lime-300"><KeyRound className="size-4.5" aria-hidden="true" /></span>
                Change Account Password
              </CardTitle>
              <CardDescription>
                Updating your password revokes older session tokens across devices.
              </CardDescription>
            </CardHeader>

            <form onSubmit={handlePasswordSubmit}>
              <CardContent className="max-w-2xl space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="vol-current-pw">Current password</Label>
                  <Input
                    id="vol-current-pw"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="h-11 rounded-xl bg-background"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="vol-new-pw">New password</Label>
                  <Input
                    id="vol-new-pw"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    required
                    placeholder="Min 8 chars, upper, lower, number, symbol"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="h-11 rounded-xl bg-background"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Minimum 8 characters with 1 uppercase, 1 lowercase, 1 number,
                    and 1 special character.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="vol-confirm-pw">Confirm new password</Label>
                  <Input
                    id="vol-confirm-pw"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="h-11 rounded-xl bg-background"
                  />
                </div>
              </CardContent>

              <CardFooter className="border-t border-border pt-4">
                <Button
                  type="submit"
                  variant="secondary"
                  disabled={isChangingPassword}
                  className="kcalio-lime-glow min-h-12 w-full rounded-2xl bg-lime-400 px-6 text-base font-bold text-emerald-950 hover:bg-lime-300 sm:w-auto"
                >
                  {isChangingPassword ? "Updating..." : "Update Password"}
                </Button>
              </CardFooter>
            </form>
          </Card>
        </TabsContent>

        <TabsContent value="sessions" className="mt-0">
          <ActiveSessionsCard />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ActiveSessionsCard() {
  const { data, isLoading, isFetching, isError, refetch } =
    useGetMySessionsQuery();
  const [revokeSession, { isLoading: isRevoking }] =
    useRevokeMySessionMutation();

  const sessions = data?.sessions ?? [];
  const maxSessions = data?.maxSessions ?? 3;

  async function handleRevoke(id: string) {
    try {
      await revokeSession(id).unwrap();
      toast.success("Session signed out.");
    } catch {
      toast.error("Could not sign out that session.");
    }
  }

  return (
    <Card className="kcalio-card-enter min-w-0 rounded-3xl border border-border bg-card shadow-sm">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
        <div>
          <CardTitle className="flex flex-wrap items-center gap-2 text-lg font-bold text-foreground sm:text-xl">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-lime-400/25 text-emerald-700 dark:bg-lime-400/15 dark:text-lime-300"><Laptop className="size-4.5" aria-hidden="true" /></span>
            Active Sessions ({sessions.length} / {maxSessions})
          </CardTitle>
          <CardDescription>
            Devices currently signed in to your account (up to {maxSessions} concurrent sessions).
          </CardDescription>
        </div>
        <Button
          type="button"
          variant="outline"
          disabled={isFetching}
          onClick={() => void refetch()}
          className="min-h-11 gap-1.5 rounded-xl px-4 font-semibold"
        >
          <RefreshCw
            className={cn("size-4", isFetching && "animate-spin")}
            aria-hidden="true"
          />
          Refresh
        </Button>
      </CardHeader>
      <CardContent className="space-y-2.5">
        {isLoading ? (
          <Skeleton className="h-20 w-full rounded-2xl" />
        ) : isError ? (
          <p className="text-xs text-muted-foreground">
            Could not load active sessions. Click Refresh to retry.
          </p>
        ) : sessions.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No active sessions found.
          </p>
        ) : (
          sessions.map((s) => (
            <div
              key={s.id}
              className="kcalio-card-enter flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-accent/40 p-4 dark:bg-card"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold break-words text-foreground">
                    {s.userAgent || "Browser / API Session"}
                  </p>
                  {s.isCurrent && (
                    <Badge variant="secondary" className="shrink-0 bg-lime-400 text-[11px] font-bold text-emerald-950 hover:bg-lime-400">
                      Current session
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  Started {new Date(s.createdAt).toLocaleString()} · Expires{" "}
                  {new Date(s.expiresAt).toLocaleDateString()}
                </p>
              </div>
              {!s.isCurrent && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={isRevoking}
                  onClick={() => void handleRevoke(s.id)}
                  className="min-h-11 gap-1.5 rounded-xl px-4 font-semibold text-destructive hover:text-destructive"
                >
                  <LogOut className="size-4" aria-hidden="true" />
                  Sign Out
                </Button>
              )}
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
