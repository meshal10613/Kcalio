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
  Phone,
  RefreshCw,
  Ruler,
  Save,
  Scale,
  Share2,
  Sparkles,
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
    <Card className="border-border/70 bg-card shadow-xs">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <UserAvatar
              id={user.id}
              role={user.role}
              name={name}
              gender={gender === "" ? null : gender}
              avatar={avatar}
              size="lg"
              rounded="2xl"
            />
            <div>
              <CardTitle className="flex flex-wrap items-center gap-2 text-lg">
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
              <CardDescription>{user.email}</CardDescription>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(bmi !== null || bmr !== null) && (
              <div className="flex items-center gap-3 rounded-lg border border-border/70 bg-muted/40 px-3 py-1.5 text-right">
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
              <Button asChild type="button" size="sm" variant="outline">
                <Link href="/onboarding" className="gap-1.5">
                  <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
                  Calorie &amp; BMI Wizard
                </Link>
              </Button>
            )}
          </div>
        </div>
      </CardHeader>

      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="profile-name">Display Name</Label>
              <Input
                id="profile-name"
                required
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-10"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-username" className="flex items-center gap-1.5">
                <AtSign className="size-3.5 text-primary" aria-hidden="true" />
                Username
              </Label>
              <Input
                id="profile-username"
                value={username}
                disabled={isAdmin}
                onChange={(e) => setUsername(e.target.value.replace(/\s+/g, ""))}
                placeholder="e.g. Nadia_Fit99!"
                className="h-9 font-mono"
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
                <Phone className="size-3.5 text-primary" aria-hidden="true" />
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
                    className="size-3.5 text-primary"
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
                className="h-9 font-mono"
              />
            </div>

            {!isAdmin && (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="profile-timezone">Timezone</Label>
                  <Select value={timezone} onValueChange={setTimezone}>
                    <SelectTrigger id="profile-timezone" className="h-10">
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
                        "flex h-9 cursor-pointer items-center justify-center rounded-md border text-xs font-medium transition-colors focus-within:ring-2 focus-within:ring-ring",
                        selected
                          ? "border-primary bg-primary text-primary-foreground shadow-xs"
                          : "border-input bg-background text-foreground hover:bg-muted/60",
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
                <Ruler className="size-3.5 text-primary" aria-hidden="true" />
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
                className="h-9 font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="profile-weight"
                className="flex items-center gap-1.5"
              >
                <Scale className="size-3.5 text-primary" aria-hidden="true" />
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
                className="h-9 font-mono"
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
                <SelectTrigger id="profile-fitness-goal" className="h-10">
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
                className="h-9 font-mono"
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
                <SelectTrigger id="profile-activity" className="h-10">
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
                <SelectTrigger id="profile-dietary" className="h-10">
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

            <div className="space-y-1.5">
              <Label htmlFor="profile-theme">Theme (Saved locally)</Label>
              <Select
                value={themePreference}
                onValueChange={(val) => setTheme(val)}
              >
                <SelectTrigger id="profile-theme" className="h-10 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ThemePreference.LIGHT}>{t("theme.light")}</SelectItem>
                  <SelectItem value={ThemePreference.DARK}>{t("theme.dark")}</SelectItem>
                  <SelectItem value={ThemePreference.SYSTEM}>{t("theme.system")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
              </>
            )}
          </div>

          {!isAdmin && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/20 px-4 py-3">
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
                onClick={() => setIsProfilePublic((prev) => !prev)}
                className="rounded-full"
              >
                {isProfilePublic ? "Public (Enabled)" : "Private (Hidden)"}
              </Button>
            </div>
          )}

          {isAdmin ? (
            <div className="rounded-xl border border-border/70 bg-muted/20 p-4 text-xs text-muted-foreground">
              Administrator profile avatar is fixed to <code className="font-mono">/l.webp</code> and cannot be shared publicly.
            </div>
          ) : (
            <div className="rounded-xl border border-border/70 bg-muted/20 p-4">
              <AvatarPicker
                gender={gender}
                selectedAvatar={avatar}
                onSelect={setAvatar}
              />
            </div>
          )}

          {!isAdmin && (
            <div className="space-y-2 rounded-xl border border-border/70 bg-muted/30 p-4">
              <div className="flex items-center justify-between">
                <Label
                  htmlFor="profile-goal"
                  className="flex items-center gap-1.5"
                >
                  <Target className="size-4 text-primary" aria-hidden="true" />
                  Daily Calorie Goal (kcal)
                </Label>
                <span className="font-mono text-sm font-bold text-primary">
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
                className="h-9 font-mono"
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
                    onClick={() => setDailyCalorieGoal(preset.value)}
                  >
                    {preset.label}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </CardContent>

        <CardFooter className="border-t border-border/60 pt-4">
          <Button type="submit" disabled={isLoading} className="gap-1.5">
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
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-wider text-primary uppercase">
          Account &amp; Nutrition Preferences
        </p>
        <h1 className="mt-0.5 flex items-center gap-2 text-2xl font-bold tracking-tight text-foreground">
          <UserIcon className="size-6 text-primary" aria-hidden="true" />
          Profile &amp; Settings
        </h1>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={handleTabChange}
        className="space-y-6"
      >
        <TabsList>
          <TabsTrigger value="info">User Info</TabsTrigger>
          <TabsTrigger value="password">Password Change</TabsTrigger>
          <TabsTrigger value="sessions">Sessions</TabsTrigger>
        </TabsList>

        <TabsContent value="info" className="mt-0 space-y-6">
          {user && (
            <ProfileEditorForm
              key={`${user.id}-${user.updatedAt ?? ""}`}
              user={user}
            />
          )}

          {user && user.role !== Role.ADMIN && (
            <>
              <Card className="border-border/70 bg-card shadow-xs">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Share2 className="size-4 text-primary" aria-hidden="true" />
                    Share Public Profile
                  </CardTitle>
                  <CardDescription>
                    Anyone with your link can view your streaks, milestone badges, and fitness summary.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap items-center justify-between gap-3">
                  {user.username ? (
                    <>
                      <code className="rounded-md border border-border/70 bg-muted/40 px-3 py-1.5 font-mono text-xs text-foreground">
                        /u/{user.username}
                      </code>
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="gap-1.5"
                          onClick={() => {
                            const url = `${window.location.origin}/u/${encodeURIComponent(user.username!)}`;
                            void navigator.clipboard?.writeText(url);
                            toast.success("Public profile link copied!");
                          }}
                        >
                          <Copy className="size-3.5" aria-hidden="true" />
                          Copy Link
                        </Button>
                        <Button asChild size="sm" className="gap-1.5">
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

              <Card className="border-border/70 bg-card shadow-xs">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <BookmarkPlus className="size-4 text-primary" aria-hidden="true" />
                    Verified Global Food Catalog
                  </CardTitle>
                  <CardDescription>
                    Browse admin-verified foods available in meal logging &amp; the
                    simulator. Need a new food? Request it from the Log Meal dialog.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="max-h-72 space-y-1.5 overflow-y-auto rounded-md border border-border/60 p-2.5">
                    {(foodsData?.foods ?? []).map((food) => (
                      <div
                        key={food.id}
                        className="flex items-center justify-between rounded-md px-2 py-1.5 text-xs hover:bg-muted/50"
                      >
                        <div>
                          <p className="font-medium text-foreground">{food.name}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {food.category}
                          </p>
                        </div>
                        <Badge variant="outline" className="font-mono text-[11px]">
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
          <Card className="border-border/70 bg-card shadow-xs">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <KeyRound className="size-4 text-primary" aria-hidden="true" />
                Change Account Password
              </CardTitle>
              <CardDescription>
                Updating your password revokes older session tokens across devices.
              </CardDescription>
            </CardHeader>

            <form onSubmit={handlePasswordSubmit}>
              <CardContent className="space-y-3.5">
                <div className="space-y-1.5">
                  <Label htmlFor="vol-current-pw">Current password</Label>
                  <Input
                    id="vol-current-pw"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="h-10"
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
                    className="h-10"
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
                    className="h-10"
                  />
                </div>
              </CardContent>

              <CardFooter className="border-t border-border/60 pt-4">
                <Button
                  type="submit"
                  variant="secondary"
                  disabled={isChangingPassword}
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
    <Card className="border-border/70 bg-card shadow-xs">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <Laptop className="size-4 text-primary" aria-hidden="true" />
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
          className="gap-1.5"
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
          <Skeleton className="h-20 w-full rounded-md" />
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
              className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border/70 bg-muted/20 p-3"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-medium text-foreground">
                    {s.userAgent || "Browser / API Session"}
                  </p>
                  {s.isCurrent && (
                    <Badge variant="secondary" className="text-[11px]">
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
                  className="gap-1.5 text-destructive hover:text-destructive"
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
