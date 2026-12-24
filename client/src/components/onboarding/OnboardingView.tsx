"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  Flame,
  HeartPulse,
  Loader2,
  Phone,
  Ruler,
  Scale,
  Sparkles,
  Target,
} from "lucide-react";
import { toast } from "sonner";
import { isValidPhoneNumber } from "react-phone-number-input";
import { AuthThemeToggler } from "@/components/AuthThemeToggler";
import { AvatarPicker } from "@/components/AvatarPicker";
import { UserAvatar } from "@/components/UserAvatar";
import { Skeleton } from "@/components/ui/skeleton";

const PhoneNumberField = dynamic(
  () =>
    import("@/components/PhoneNumberField").then((m) => m.PhoneNumberField),
  { ssr: false, loading: () => <Skeleton className="h-10 w-full rounded-md" /> }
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
import { APP_NAME } from "@/lib/env";
import {
  getDefaultAvatarIdForGender,
  isAvatarValidForGender,
} from "@/lib/avatars";
import {
  calculateAgeFromDateString,
  calculateBmi,
  calculateBmr,
  cn,
  getBmiInsight,
} from "@/lib/utils";
import { useAppSelector } from "@/store";
import { useUpdateProfileMutation } from "@/store/api/authApi";
import { useTranslation } from "@/i18n/I18nProvider";
import { ActivityLevel, DietaryPreference, FitnessGoal, Gender } from "@/types/enum";
import type { UserProfile } from "@/types/user";

const ACTIVITY_OPTIONS = [
  {
    value: "1.2",
    label: "Sedentary (Desk / Little Exercise)",
    multiplier: 1.2,
  },
  {
    value: "1.375",
    label: "Lightly Active (1–3 days / week)",
    multiplier: 1.375,
  },
  {
    value: "1.55",
    label: "Moderately Active (3–5 days / week)",
    multiplier: 1.55,
  },
  {
    value: "1.725",
    label: "Very Active (6–7 days / week)",
    multiplier: 1.725,
  },
] as const;

function AnimatedNumber({
  target,
  decimals = 0,
}: {
  target: number;
  decimals?: number;
}) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    if (prefersReducedMotion) {
      rafId = requestAnimationFrame(() => setDisplay(target));
      return () => cancelAnimationFrame(rafId);
    }

    const duration = 700;
    const startTime = performance.now();

    function frame(now: number) {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - (1 - progress) ** 3;
      const value = target * eased;
      setDisplay(
        decimals > 0
          ? Number(value.toFixed(decimals))
          : Math.round(value),
      );
      if (progress < 1) {
        rafId = requestAnimationFrame(frame);
      }
    }

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [target, decimals]);

  return (
    <>
      {decimals > 0
        ? display.toFixed(decimals)
        : display.toLocaleString("en-US")}
    </>
  );
}

function OnboardingWizard({ user }: { user: UserProfile }) {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [stepError, setStepError] = useState<string | null>(null);

  const [phoneNumber, setPhoneNumber] = useState(user.phoneNumber ?? "");
  const [gender, setGender] = useState<Gender | "">(user.gender ?? "");
  const [avatar, setAvatar] = useState<string | null>(user.avatar ?? null);
  const [dateOfBirth, setDateOfBirth] = useState(user.dateOfBirth ?? "");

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
  const [activityLevel, setActivityLevel] = useState<string>("1.375");
  const [fitnessGoal, setFitnessGoal] = useState<FitnessGoal>(
    user.fitnessGoal ?? FitnessGoal.MAINTAIN_WEIGHT
  );
  const [dietaryPreference, setDietaryPreference] = useState<DietaryPreference>(
    user.dietaryPreference ?? DietaryPreference.BALANCED
  );
  const [targetWeightInput, setTargetWeightInput] = useState<string>(
    user.targetWeight !== null && user.targetWeight !== undefined
      ? String(user.targetWeight)
      : ""
  );
  const [dailyCalorieGoal, setDailyCalorieGoal] = useState<number>(
    user.dailyCalorieGoal || 2000,
  );
  const [goalEditedManually, setGoalEditedManually] = useState(false);
  const { t } = useTranslation();

  const ACTIVITY_ENUM_MAP: Record<string, ActivityLevel> = {
    "1.2": ActivityLevel.SEDENTARY,
    "1.375": ActivityLevel.LIGHT,
    "1.55": ActivityLevel.MODERATE,
    "1.725": ActivityLevel.ACTIVE,
  };

  const [updateProfile, { isLoading }] = useUpdateProfileMutation();

  const computedAge = calculateAgeFromDateString(dateOfBirth);
  const heightNum = Number(heightInput);
  const weightNum = Number(weightInput);
  const activityMultiplier =
    ACTIVITY_OPTIONS.find((item) => item.value === activityLevel)?.multiplier ??
    1.375;

  const bmr = calculateBmr({
    weightKg: Number.isFinite(weightNum) ? weightNum : null,
    heightCm: Number.isFinite(heightNum) ? heightNum : null,
    age: computedAge,
    gender: gender || null,
  });

  const recommendedTdee =
    bmr !== null
      ? Math.max(800, Math.min(8000, Math.round(bmr * activityMultiplier)))
      : null;

  const bmi = calculateBmi(
    Number.isFinite(weightNum) ? weightNum : null,
    Number.isFinite(heightNum) ? heightNum : null,
  );
  const bmiInsight = getBmiInsight(bmi);

  const bmiMeterPercent =
    bmi !== null ? Math.min(100, Math.max(8, Math.round((bmi / 40) * 100))) : 0;

  function handleNextFromStep1() {
    setStepError(null);

    if (!phoneNumber.trim() || !isValidPhoneNumber(phoneNumber.trim())) {
      setStepError(
        "Please enter a valid phone number with country code (default: Bangladesh +880).",
      );
      return;
    }

    if (gender !== Gender.MAN && gender !== Gender.WOMAN) {
      setStepError("Please select your gender (Man or Woman).");
      return;
    }

    if (
      !dateOfBirth ||
      !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth) ||
      computedAge === null ||
      computedAge < 5 ||
      computedAge > 120
    ) {
      setStepError("Please enter a valid date of birth.");
      return;
    }

    setStep(2);
  }

  function handleHeightOrWeightOrActivityChange(
    nextHeightStr: string,
    nextWeightStr: string,
    nextActivityStr: string,
    manualOverride = goalEditedManually,
  ) {
    if (manualOverride) return;
    const h = Number(nextHeightStr);
    const w = Number(nextWeightStr);
    const mult =
      ACTIVITY_OPTIONS.find((item) => item.value === nextActivityStr)
        ?.multiplier ?? 1.375;
    const nextBmr = calculateBmr({
      weightKg: Number.isFinite(w) ? w : null,
      heightCm: Number.isFinite(h) ? h : null,
      age: computedAge,
      gender: gender || null,
    });
    if (nextBmr !== null) {
      setDailyCalorieGoal(
        Math.max(800, Math.min(8000, Math.round(nextBmr * mult))),
      );
    }
  }

  function handleNextFromStep2() {
    setStepError(null);

    if (!heightInput.trim() || !Number.isFinite(heightNum) || heightNum < 50 || heightNum > 260) {
      setStepError("Please enter a valid height between 50 and 260 cm.");
      return;
    }

    if (!weightInput.trim() || !Number.isFinite(weightNum) || weightNum < 20 || weightNum > 400) {
      setStepError("Please enter a valid weight between 20 and 400 kg.");
      return;
    }

    if (
      !Number.isInteger(dailyCalorieGoal) ||
      dailyCalorieGoal < 800 ||
      dailyCalorieGoal > 8000
    ) {
      setStepError(
        "Please enter a whole-number daily calorie goal between 800 and 8,000 kcal.",
      );
      return;
    }

    setStep(3);
  }

  async function handleFinishAndSave() {
    setStepError(null);
    if (gender !== Gender.MAN && gender !== Gender.WOMAN) {
      setStep(1);
      return;
    }

    try {
      const parsedTargetWeight =
        targetWeightInput.trim() !== "" && Number.isFinite(Number(targetWeightInput))
          ? Number(targetWeightInput)
          : null;
      await updateProfile({
        name: user.name,
        phoneNumber: phoneNumber.trim(),
        gender,
        avatar: isAvatarValidForGender(avatar, gender)
          ? avatar
          : getDefaultAvatarIdForGender(gender),
        dateOfBirth,
        height: heightNum,
        weight: weightNum,
        targetWeight: parsedTargetWeight,
        fitnessGoal,
        activityLevel: ACTIVITY_ENUM_MAP[activityLevel] ?? ActivityLevel.MODERATE,
        dietaryPreference,
        dailyCalorieGoal,
        autoCalculateCalories: !goalEditedManually,
      }).unwrap();
      toast.success("Your personalized body metrics & calorie goal are saved!");
      router.replace("/dashboard");
      router.refresh();
    } catch (err: unknown) {
      const msg =
        (err as { data?: { error?: string } })?.data?.error ||
        "Could not save your profile details.";
      setStepError(msg);
      toast.error(msg);
    }
  }

  function handleSkip() {
    router.replace("/dashboard");
    router.refresh();
  }

  return (
    <div className="relative flex min-h-screen flex-col justify-between bg-background">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -top-40 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />
      </div>

      <header className="relative z-10 flex items-center justify-between px-6 py-5 sm:px-8">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center overflow-hidden rounded-xl border border-border/60 bg-white shadow-sm">
            <Image
              src="/logo/l.webp"
              alt={`${APP_NAME} logo`}
              width={36}
              height={36}
              className="size-full object-contain p-0.5"
              priority
            />
          </div>
          <div>
            <span className="text-base font-semibold tracking-tight text-foreground">
              {APP_NAME}
            </span>
            <p className="text-[11px] leading-none text-muted-foreground">
              Personalized Setup
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleSkip}
            className="text-muted-foreground hover:text-foreground"
          >
            Skip for now
          </Button>
          <AuthThemeToggler />
        </div>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-6">
        <div className="w-full max-w-xl space-y-4">
          {/* Step Progress Bar */}
          <div className="flex items-center justify-between gap-2 px-1">
            {[
              { id: 1, title: "Contact & Identity" },
              { id: 2, title: "Body & Calorie Need" },
              { id: 3, title: "BMI & BMR Summary" },
            ].map((item) => {
              const active = step === item.id;
              const completed = step > item.id;
              return (
                <div key={item.id} className="flex flex-1 flex-col gap-1.5">
                  <div
                    className={cn(
                      "h-1.5 rounded-full transition-all duration-300",
                      completed || active ? "bg-primary" : "bg-muted",
                    )}
                  />
                  <span
                    className={cn(
                      "text-[11px] font-medium",
                      active ? "text-primary" : "text-muted-foreground",
                    )}
                  >
                    {item.id}. {item.title}
                  </span>
                </div>
              );
            })}
          </div>

          <Card className="border-border/70 bg-card/95 shadow-lg backdrop-blur-xs">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-xl font-bold tracking-tight">
                  {step === 1 && "Tell us a bit about you"}
                  {step === 2 && "Your height, weight & calorie target"}
                  {step === 3 && "Your personalized BMI & BMR summary"}
                </CardTitle>
                <Badge variant="outline" className="font-mono text-xs">
                  Step {step} / 3
                </Badge>
              </div>
              <CardDescription>
                {step === 1 &&
                  "All fields are required to tailor calorie calculations—or click Skip anytime."}
                {step === 2 &&
                  "We calculate your daily body energy needs using the Mifflin-St Jeor formula."}
                {step === 3 &&
                  "Review your animated metabolic metrics before jumping into your dashboard."}
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              {stepError && (
                <div
                  role="alert"
                  className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
                >
                  {stepError}
                </div>
              )}

              {step === 1 && (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="onboarding-phone"
                      className="flex items-center gap-1.5"
                    >
                      <Phone
                        className="size-3.5 text-primary"
                        aria-hidden="true"
                      />
                      Phone Number (with country code)
                    </Label>
                    <PhoneNumberField
                      id="onboarding-phone"
                      required
                      value={phoneNumber}
                      onChange={(next) => {
                        setPhoneNumber(next);
                        if (stepError) setStepError(null);
                      }}
                      ariaInvalid={Boolean(stepError)}
                    />
                    <p className="text-[11px] text-muted-foreground">
                      Defaults to Bangladesh (+880). Stored securely with
                      country code.
                    </p>
                  </div>

                  <fieldset className="space-y-1.5">
                    <legend className="text-sm leading-none font-medium">
                      Gender
                    </legend>
                    <div className="grid grid-cols-2 gap-3 pt-1">
                      {(
                        [
                          { label: "Man", value: Gender.MAN },
                          { label: "Woman", value: Gender.WOMAN },
                        ] as const
                      ).map((opt) => {
                        const selected = gender === opt.value;
                        return (
                          <label
                            key={opt.value}
                            className={cn(
                              "flex h-11 cursor-pointer items-center justify-center rounded-xl border text-sm font-semibold transition-all focus-within:ring-2 focus-within:ring-ring",
                              selected
                                ? "border-primary bg-primary text-primary-foreground shadow-xs"
                                : "border-input bg-background hover:bg-muted/60",
                            )}
                          >
                            <input
                              type="radio"
                              name="onboarding-gender"
                              value={opt.value}
                              checked={selected}
                              onChange={() => {
                                setGender(opt.value);
                                if (!isAvatarValidForGender(avatar, opt.value)) {
                                  setAvatar(getDefaultAvatarIdForGender(opt.value));
                                }
                                if (stepError) setStepError(null);
                              }}
                              className="sr-only"
                            />
                            {opt.label}
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label
                        htmlFor="onboarding-dob"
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
                          ? `Age: ${computedAge} yrs`
                          : "Required"}
                      </span>
                    </div>
                    <Input
                      id="onboarding-dob"
                      type="date"
                      required
                      min="1900-01-01"
                      value={dateOfBirth}
                      onChange={(e) => {
                        setDateOfBirth(e.target.value);
                        if (stepError) setStepError(null);
                      }}
                      className="h-10 font-mono"
                    />
                  </div>

                  {gender !== "" && (
                    <div className="rounded-xl border border-border/70 bg-muted/20 p-3">
                      <AvatarPicker
                        gender={gender}
                        selectedAvatar={avatar}
                        onSelect={setAvatar}
                      />
                    </div>
                  )}
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="onboarding-height"
                        className="flex items-center gap-1.5"
                      >
                        <Ruler
                          className="size-3.5 text-primary"
                          aria-hidden="true"
                        />
                        Height (cm)
                      </Label>
                      <Input
                        id="onboarding-height"
                        type="number"
                        required
                        min={50}
                        max={260}
                        step="0.5"
                        placeholder="e.g. 172"
                        value={heightInput}
                        onChange={(e) => {
                          const next = e.target.value;
                          setHeightInput(next);
                          handleHeightOrWeightOrActivityChange(
                            next,
                            weightInput,
                            activityLevel,
                          );
                          if (stepError) setStepError(null);
                        }}
                        className="h-10 font-mono"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label
                        htmlFor="onboarding-weight"
                        className="flex items-center gap-1.5"
                      >
                        <Scale
                          className="size-3.5 text-primary"
                          aria-hidden="true"
                        />
                        Weight (kg)
                      </Label>
                      <Input
                        id="onboarding-weight"
                        type="number"
                        required
                        min={20}
                        max={400}
                        step="0.5"
                        placeholder="e.g. 68"
                        value={weightInput}
                        onChange={(e) => {
                          const next = e.target.value;
                          setWeightInput(next);
                          handleHeightOrWeightOrActivityChange(
                            heightInput,
                            next,
                            activityLevel,
                          );
                          if (stepError) setStepError(null);
                        }}
                        className="h-10 font-mono"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label
                      htmlFor="onboarding-activity"
                      className="flex items-center gap-1.5"
                    >
                      <Activity
                        className="size-3.5 text-primary"
                        aria-hidden="true"
                      />
                      Daily Activity Level
                    </Label>
                    <Select
                      value={activityLevel}
                      onValueChange={(next) => {
                        setActivityLevel(next);
                        handleHeightOrWeightOrActivityChange(
                          heightInput,
                          weightInput,
                          next,
                          false,
                        );
                        setGoalEditedManually(false);
                      }}
                    >
                      <SelectTrigger id="onboarding-activity" className="h-10">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ACTIVITY_OPTIONS.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-3 rounded-xl border border-primary/30 bg-primary/5 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-primary uppercase">
                          Needed Calories for Your Body
                        </p>
                        <p className="text-sm font-medium text-foreground">
                          {recommendedTdee !== null
                            ? `Estimated daily need: ${recommendedTdee.toLocaleString("en-US")} kcal / day (BMR: ${bmr?.toLocaleString("en-US")} kcal)`
                            : "Enter your height and weight above to calculate your body need."}
                        </p>
                      </div>
                      {recommendedTdee !== null && (
                        <div className="flex flex-wrap gap-1.5">
                          <Button
                            type="button"
                            size="xs"
                            variant="outline"
                            onClick={() => {
                              setGoalEditedManually(true);
                              setDailyCalorieGoal(
                                Math.max(800, recommendedTdee - 300),
                              );
                            }}
                          >
                            Fat Loss ({recommendedTdee - 300})
                          </Button>
                          <Button
                            type="button"
                            size="xs"
                            variant="secondary"
                            onClick={() => {
                              setGoalEditedManually(false);
                              setDailyCalorieGoal(recommendedTdee);
                            }}
                          >
                            Maintain ({recommendedTdee})
                          </Button>
                          <Button
                            type="button"
                            size="xs"
                            variant="outline"
                            onClick={() => {
                              setGoalEditedManually(true);
                              setDailyCalorieGoal(
                                Math.min(8000, recommendedTdee + 250),
                              );
                            }}
                          >
                            Surplus ({recommendedTdee + 250})
                          </Button>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="space-y-1.5">
                        <Label htmlFor="onboarding-fitness-goal">Fitness Goal</Label>
                        <Select
                          value={fitnessGoal}
                          onValueChange={(val) => setFitnessGoal(val as FitnessGoal)}
                        >
                          <SelectTrigger id="onboarding-fitness-goal" className="h-10">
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
                        <Label htmlFor="onboarding-dietary">Dietary Preference</Label>
                        <Select
                          value={dietaryPreference}
                          onValueChange={(val) =>
                            setDietaryPreference(val as DietaryPreference)
                          }
                        >
                          <SelectTrigger id="onboarding-dietary" className="h-10">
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
                        <Label htmlFor="onboarding-target-weight">
                          Target Weight (kg, optional)
                        </Label>
                        <Input
                          id="onboarding-target-weight"
                          type="number"
                          min={20}
                          max={400}
                          step="0.5"
                          placeholder="e.g. 65"
                          value={targetWeightInput}
                          onChange={(e) => setTargetWeightInput(e.target.value)}
                          className="h-10 font-mono"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Label
                          htmlFor="onboarding-goal"
                          className="flex items-center gap-1.5"
                        >
                          <Target
                            className="size-3.5 text-primary"
                            aria-hidden="true"
                          />
                          Set Your Daily Calorie Goal (kcal)
                        </Label>
                        <span className="font-mono text-sm font-bold text-primary">
                          {dailyCalorieGoal.toLocaleString("en-US")} kcal
                        </span>
                      </div>
                      <Input
                        id="onboarding-goal"
                        type="number"
                        required
                        min={800}
                        max={8000}
                        step={50}
                        value={dailyCalorieGoal}
                        onChange={(e) => {
                          setGoalEditedManually(true);
                          setDailyCalorieGoal(Number(e.target.value) || 0);
                        }}
                        className="h-10 font-mono"
                      />
                    </div>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4">
                  <div className="flex items-center gap-3 rounded-2xl border border-border/70 bg-muted/25 p-3">
                    <UserAvatar
                      id={user.id}
                      name={user.name}
                      gender={gender === "" ? null : gender}
                      avatar={avatar}
                      size="lg"
                      rounded="2xl"
                    />
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        {user.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {gender === Gender.WOMAN ? "Woman" : "Man"} · {computedAge ?? "—"} yrs ·{" "}
                        {phoneNumber}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {/* Animated BMI Card */}
                    <div className="rounded-2xl border border-border/70 bg-muted/30 p-4">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase">
                          <HeartPulse
                            className="size-4 text-primary kcalio-float-badge"
                            aria-hidden="true"
                          />
                          Body Mass Index (BMI)
                        </span>
                        <Badge
                          variant="outline"
                          className={bmiInsight.badgeClass}
                        >
                          {bmiInsight.category}
                        </Badge>
                      </div>
                      <p className="mt-2 font-mono text-3xl font-bold text-foreground">
                        {bmi !== null ? (
                          <AnimatedNumber target={bmi} decimals={1} />
                        ) : (
                          "—"
                        )}
                      </p>
                      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-sky-500 via-emerald-500 to-amber-500 transition-all duration-700"
                          style={{ width: `${bmiMeterPercent}%` }}
                        />
                      </div>
                      <p className="mt-1.5 text-[11px] text-muted-foreground">
                        Based on {heightNum} cm height &amp; {weightNum} kg
                        weight
                      </p>
                    </div>

                    {/* Animated BMR Card */}
                    <div className="rounded-2xl border border-border/70 bg-muted/30 p-4">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase">
                          <Flame
                            className="size-4 text-amber-500 kcalio-float-badge"
                            aria-hidden="true"
                          />
                          Basal Metabolic Rate
                        </span>
                        <Badge variant="secondary" className="text-[11px]">
                          Resting Burn
                        </Badge>
                      </div>
                      <p className="mt-2 font-mono text-3xl font-bold text-foreground">
                        {bmr !== null ? <AnimatedNumber target={bmr} /> : "—"}
                        <span className="ml-1.5 text-sm font-normal text-muted-foreground">
                          kcal/day
                        </span>
                      </p>
                      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary transition-all duration-700"
                          style={{
                            width: `${recommendedTdee ? Math.min(100, Math.round(((bmr ?? 0) / recommendedTdee) * 100)) : 70}%`,
                          }}
                        />
                      </div>
                      <p className="mt-1.5 text-[11px] text-muted-foreground">
                        Daily Target:{" "}
                        <strong className="text-foreground">
                          {dailyCalorieGoal.toLocaleString("en-US")} kcal
                        </strong>
                      </p>
                    </div>
                  </div>

                  {/* Motivating Message */}
                  <div className="rounded-2xl border border-primary/30 bg-primary/10 p-4">
                    <div className="flex items-start gap-3">
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
                        <Sparkles className="size-4" aria-hidden="true" />
                      </div>
                      <div className="space-y-1">
                        <p className="text-sm font-semibold text-foreground">
                          You&apos;re all set, {user.name.split(" ")[0]}!
                        </p>
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          {bmiInsight.message} Your{" "}
                          <strong className="text-foreground">
                            {dailyCalorieGoal.toLocaleString("en-US")} kcal
                          </strong>{" "}
                          goal will guide every meal log on Kcalio.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>

            <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-4">
              <div className="flex items-center gap-2">
                {step > 1 && (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isLoading}
                    onClick={() => {
                      setStepError(null);
                      setStep((prev) => (prev === 3 ? 2 : 1));
                    }}
                    className="gap-1.5"
                  >
                    <ArrowLeft className="size-4" aria-hidden="true" />
                    Back
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  disabled={isLoading}
                  onClick={handleSkip}
                >
                  Skip
                </Button>
              </div>

              {step === 1 && (
                <Button
                  type="button"
                  onClick={handleNextFromStep1}
                  className="gap-1.5"
                >
                  Continue
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Button>
              )}

              {step === 2 && (
                <Button
                  type="button"
                  onClick={handleNextFromStep2}
                  className="gap-1.5"
                >
                  View BMI &amp; BMR Summary
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Button>
              )}

              {step === 3 && (
                <Button
                  type="button"
                  disabled={isLoading}
                  onClick={handleFinishAndSave}
                  className="gap-1.5"
                >
                  {isLoading ? (
                    <>
                      <Loader2
                        className="size-4 animate-spin"
                        aria-hidden="true"
                      />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Check className="size-4" aria-hidden="true" />
                      Save &amp; Go to Dashboard
                    </>
                  )}
                </Button>
              )}
            </CardFooter>
          </Card>
        </div>
      </main>
    </div>
  );
}

export function OnboardingView() {
  const user = useAppSelector((state) => state.user.user);
  if (!user) {
    return null;
  }
  return <OnboardingWizard key={user.id} user={user} />;
}
