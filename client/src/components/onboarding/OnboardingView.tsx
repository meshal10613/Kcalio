"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Activity,
  Armchair,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  Flame,
  Footprints,
  HeartPulse,
  Loader2,
  Phone,
  Ruler,
  Scale,
  Sparkles,
  Target,
  User,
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
  { ssr: false, loading: () => <Skeleton className="h-11 w-full rounded-xl" /> }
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
import { Slider } from "@/components/ui/slider";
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
    label: "Lightly Active (1â€“3 days / week)",
    multiplier: 1.375,
  },
  {
    value: "1.55",
    label: "Moderately Active (3â€“5 days / week)",
    multiplier: 1.55,
  },
  {
    value: "1.725",
    label: "Very Active (6â€“7 days / week)",
    multiplier: 1.725,
  },
] as const;

const ACTIVITY_DISPLAY: Record<
  string,
  { title: string; detail: string; icon: typeof Armchair }
> = {
  "1.2": { title: "Sedentary", detail: "Mostly sitting", icon: Armchair },
  "1.375": { title: "Lightly Active", detail: "1-3 days / week", icon: Footprints },
  "1.55": { title: "Moderately Active", detail: "3-5 days / week", icon: Activity },
  "1.725": { title: "Very Active", detail: "6-7 days / week", icon: Flame },
};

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
    if (!phoneNumber.trim() || !isValidPhoneNumber(phoneNumber.trim())) {
      toast.error(
        "Please enter a valid phone number with country code (default: Bangladesh +880).",
      );
      return;
    }

    if (gender !== Gender.MAN && gender !== Gender.WOMAN) {
      toast.error("Please select your gender (Man or Woman).");
      return;
    }

    if (
      !dateOfBirth ||
      !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth) ||
      computedAge === null ||
      computedAge < 5 ||
      computedAge > 120
    ) {
      toast.error("Please enter a valid date of birth.");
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
    if (!heightInput.trim() || !Number.isFinite(heightNum) || heightNum < 50 || heightNum > 260) {
      toast.error("Please enter a valid height between 50 and 260 cm.");
      return;
    }

    if (!weightInput.trim() || !Number.isFinite(weightNum) || weightNum < 20 || weightNum > 400) {
      toast.error("Please enter a valid weight between 20 and 400 kg.");
      return;
    }

    if (
      !Number.isInteger(dailyCalorieGoal) ||
      dailyCalorieGoal < 800 ||
      dailyCalorieGoal > 8000
    ) {
      toast.error(
        "Please enter a whole-number daily calorie goal between 800 and 8,000 kcal.",
      );
      return;
    }

    setStep(3);
  }

  async function handleFinishAndSave() {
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
      toast.error(msg);
    }
  }

  function handleSkip() {
    router.replace("/dashboard");
    router.refresh();
  }

  return (
    <div className="kcalio-page-enter relative flex min-h-dvh flex-col justify-between overflow-x-clip bg-background text-foreground">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -top-40 left-1/2 h-105 w-180 -translate-x-1/2 rounded-full bg-lime-400/10 blur-3xl dark:bg-lime-400/5" />
        <div className="absolute -bottom-48 -left-24 h-96 w-96 rounded-full bg-primary/10 blur-3xl" />
      </div>

      <header className="relative z-10 flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8 sm:py-5">
        <div className="flex items-center gap-2.5">
          <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border/60 bg-white shadow-sm">
            <Image
              src="/logo/l.webp"
              alt={`${APP_NAME} logo`}
              width={40}
              height={40}
              className="size-full object-contain p-0.5"
              priority
            />
          </div>
          <div>
            <span className="text-base font-bold tracking-tight text-foreground">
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
            className="h-11 rounded-xl px-3 text-muted-foreground hover:text-foreground"
          >
            Skip for now
          </Button>
          <AuthThemeToggler />
        </div>
      </header>

      <main className="relative z-10 flex flex-1 items-start justify-center px-4 py-4 sm:py-6 lg:items-center">
        <div className="w-full max-w-2xl min-w-0 space-y-4 lg:max-w-3xl">
          {/* Step Progress Bar */}
          <ol
            aria-label="Onboarding progress"
            className="kcalio-card-enter flex items-start gap-2 px-1 sm:gap-3"
          >
            {[
              { id: 1, title: "Contact & Identity" },
              { id: 2, title: "Body & Calorie Need" },
              { id: 3, title: "BMI & BMR Summary" },
            ].map((item) => {
              const active = step === item.id;
              const completed = step > item.id;
              return (
                <li
                  key={item.id}
                  aria-current={active ? "step" : undefined}
                  className="flex min-w-0 flex-1 flex-col gap-2"
                >
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors",
                        completed
                          ? "bg-lime-400 text-emerald-950"
                          : active
                            ? "bg-lime-400 text-emerald-950 ring-4 ring-lime-400/25"
                            : "bg-muted text-muted-foreground",
                      )}
                    >
                      {completed ? <Check className="size-4" /> : item.id}
                    </span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "h-1.5 min-w-0 flex-1 rounded-full transition-colors duration-300",
                        completed || active ? "bg-lime-500" : "bg-muted",
                      )}
                    />
                  </div>
                  <span
                    className={cn(
                      "text-[11px] leading-tight font-semibold text-balance sm:text-xs",
                      active
                        ? "text-emerald-700 dark:text-lime-300"
                        : "text-muted-foreground",
                    )}
                  >
                    {item.title}
                  </span>
                </li>
              );
            })}
          </ol>

          <Card className="kcalio-card-enter rounded-3xl border-border/70 bg-card/95 shadow-xl shadow-emerald-950/5 backdrop-blur dark:shadow-black/30" style={{ animationDelay: "60ms" }}>
            <CardHeader className="px-5 pt-2 sm:px-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="min-w-0 text-xl font-bold tracking-tight text-balance text-foreground sm:text-2xl">
                  {step === 1 && "Tell us a bit about you"}
                  {step === 2 && "Your height, weight & calorie target"}
                  {step === 3 && "Your personalized BMI & BMR summary"}
                </CardTitle>
                <Badge variant="outline" className="shrink-0 rounded-full border-lime-500/40 bg-lime-400/15 px-2.5 py-1 font-mono text-xs font-bold text-emerald-800 dark:text-lime-200">
                  Step {step} / 3
                </Badge>
              </div>
              <CardDescription>
                {step === 1 &&
                  "All fields are required to tailor calorie calculationsâ€”or click Skip anytime."}
                {step === 2 &&
                  "We calculate your daily body energy needs using the Mifflin-St Jeor formula."}
                {step === 3 &&
                  "Review your animated metabolic metrics before jumping into your dashboard."}
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4 px-5 sm:px-7">
              {step === 1 && (
                <div className="kcalio-card-enter space-y-5">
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
                      }}
                      ariaInvalid={false}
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
                              "kcalio-hover-lift relative flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-2xl border px-3 py-3 text-sm font-semibold transition-all focus-within:ring-2 focus-within:ring-lime-500 focus-within:ring-offset-2",
                              selected
                                ? "border-lime-500 bg-lime-400/15 text-foreground shadow-sm ring-1 ring-lime-500/40"
                                : "border-border bg-background/60 text-muted-foreground hover:border-lime-500/40 hover:bg-accent/60 hover:text-foreground",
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
                              }}
                              className="sr-only"
                            />
                            <User
                              className={cn(
                                "size-5 shrink-0",
                                selected
                                  ? "text-emerald-700 dark:text-lime-300"
                                  : "text-muted-foreground",
                              )}
                              aria-hidden="true"
                            />
                            {opt.label}
                            {selected && (
                              <span
                                aria-hidden="true"
                                className="absolute top-2 right-2 flex size-5 items-center justify-center rounded-full bg-lime-400 text-emerald-950"
                              >
                                <Check className="size-3.5" />
                              </span>
                            )}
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
                      }}
                      className="h-11 rounded-xl bg-background/60 font-mono"
                    />
                  </div>

                  {gender !== "" && (
                    <div className="rounded-2xl border border-border/70 bg-accent/50 p-3 sm:p-4">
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
                <div className="kcalio-card-enter space-y-5">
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
                        }}
                        className="h-11 rounded-xl bg-background/60 font-mono"
                      />
                      <Slider
                        aria-label="Height in centimetres"
                        min={120}
                        max={220}
                        step={0.5}
                        value={[
                          Math.min(
                            220,
                            Math.max(
                              120,
                              Number.isFinite(heightNum) && heightNum > 0
                                ? heightNum
                                : 170,
                            ),
                          ),
                        ]}
                        onValueChange={([next]) => {
                          const nextValue = String(next);
                          setHeightInput(nextValue);
                          handleHeightOrWeightOrActivityChange(
                            nextValue,
                            weightInput,
                            activityLevel,
                          );
                        }}
                        className="h-10 px-1 [&_[data-slot=slider-range]]:bg-lime-500 [&_[data-slot=slider-thumb]]:size-5 [&_[data-slot=slider-thumb]]:border-2 [&_[data-slot=slider-thumb]]:border-lime-600 [&_[data-slot=slider-thumb]]:bg-white [&_[data-slot=slider-thumb]]:shadow-md"
                      />
                      <div
                        className="flex justify-between text-[11px] text-muted-foreground"
                        aria-hidden="true"
                      >
                        <span>120 cm</span>
                        <span>220 cm</span>
                      </div>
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
                        }}
                        className="h-11 rounded-xl bg-background/60 font-mono"
                      />
                      <Slider
                        aria-label="Weight in kilograms"
                        min={40}
                        max={120}
                        step={0.5}
                        value={[
                          Math.min(
                            120,
                            Math.max(
                              40,
                              Number.isFinite(weightNum) && weightNum > 0
                                ? weightNum
                                : 70,
                            ),
                          ),
                        ]}
                        onValueChange={([next]) => {
                          const nextValue = String(next);
                          setWeightInput(nextValue);
                          handleHeightOrWeightOrActivityChange(
                            heightInput,
                            nextValue,
                            activityLevel,
                          );
                        }}
                        className="h-10 px-1 [&_[data-slot=slider-range]]:bg-lime-500 [&_[data-slot=slider-thumb]]:size-5 [&_[data-slot=slider-thumb]]:border-2 [&_[data-slot=slider-thumb]]:border-lime-600 [&_[data-slot=slider-thumb]]:bg-white [&_[data-slot=slider-thumb]]:shadow-md"
                      />
                      <div
                        className="flex justify-between text-[11px] text-muted-foreground"
                        aria-hidden="true"
                      >
                        <span>40 kg</span>
                        <span>120 kg</span>
                      </div>
                    </div>
                  </div>

                  <fieldset className="space-y-1.5">
                    <legend className="flex items-center gap-1.5 text-sm leading-none font-medium">
                      <Activity
                        className="size-3.5 text-primary"
                        aria-hidden="true"
                      />
                      Daily Activity Level
                    </legend>
                    <div className="grid grid-cols-2 gap-2.5 pt-1 lg:grid-cols-4">
                      {ACTIVITY_OPTIONS.map((opt) => {
                        const selected = activityLevel === opt.value;
                        const display = ACTIVITY_DISPLAY[opt.value];
                        const DisplayIcon = display.icon;
                        return (
                          <label
                            key={opt.value}
                            className={cn(
                              "kcalio-hover-lift relative flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border px-2 py-3 text-center transition-all focus-within:ring-2 focus-within:ring-lime-500 focus-within:ring-offset-2",
                              selected
                                ? "border-lime-500 bg-lime-400/15 shadow-sm ring-1 ring-lime-500/40"
                                : "border-border bg-background/60 hover:border-lime-500/40 hover:bg-accent/60",
                            )}
                          >
                            <input
                              type="radio"
                              name="onboarding-activity"
                              value={opt.value}
                              checked={selected}
                              onChange={() => {
                                const next = opt.value;
                                setActivityLevel(next);
                                handleHeightOrWeightOrActivityChange(
                                  heightInput,
                                  weightInput,
                                  next,
                                  false,
                                );
                                setGoalEditedManually(false);
                              }}
                              className="sr-only"
                            />
                            <DisplayIcon
                              className={cn(
                                "size-5",
                                selected
                                  ? "text-emerald-700 dark:text-lime-300"
                                  : "text-muted-foreground",
                              )}
                              aria-hidden="true"
                            />
                            <span className="text-xs leading-tight font-semibold text-balance text-foreground">
                              {display.title}
                            </span>
                            <span className="text-[11px] leading-tight text-muted-foreground">
                              {display.detail}
                            </span>
                            {selected && (
                              <span
                                aria-hidden="true"
                                className="absolute top-2 right-2 flex size-5 items-center justify-center rounded-full bg-lime-400 text-emerald-950"
                              >
                                <Check className="size-3.5" />
                              </span>
                            )}
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>

                  <div className="space-y-4 rounded-3xl border border-lime-500/30 bg-linear-to-br from-lime-400/10 via-accent/60 to-transparent p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold tracking-wide text-emerald-700 uppercase dark:text-lime-300">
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
                            variant="outline"
                            onClick={() => {
                              setGoalEditedManually(true);
                              setDailyCalorieGoal(
                                Math.max(800, recommendedTdee - 300),
                              );
                            }}
                            className="h-10 rounded-full px-3.5 text-xs font-semibold" 
                          >
                            Fat Loss ({recommendedTdee - 300})
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            onClick={() => {
                              setGoalEditedManually(false);
                              setDailyCalorieGoal(recommendedTdee);
                            }}
                            className="h-10 rounded-full bg-lime-400 px-3.5 text-xs font-bold text-emerald-950 shadow-sm shadow-lime-500/25 hover:bg-lime-300" 
                          >
                            Maintain ({recommendedTdee})
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                              setGoalEditedManually(true);
                              setDailyCalorieGoal(
                                Math.min(8000, recommendedTdee + 250),
                              );
                            }}
                            className="h-10 rounded-full px-3.5 text-xs font-semibold" 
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
                          <SelectTrigger id="onboarding-fitness-goal" className="h-11 w-full min-w-0 rounded-xl bg-background/60 data-[size=default]:h-11">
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
                          <SelectTrigger id="onboarding-dietary" className="h-11 w-full min-w-0 rounded-xl bg-background/60 data-[size=default]:h-11">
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
                          className="h-11 rounded-xl bg-background/60 font-mono"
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
                        <span className="shrink-0 rounded-full bg-lime-400 px-2.5 py-1 font-mono text-xs font-bold text-emerald-950">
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
                        className="h-11 rounded-xl bg-background/60 font-mono"
                      />
                      <Slider
                        aria-label="Daily calorie goal in kilocalories"
                        min={800}
                        max={4000}
                        step={50}
                        value={[
                          Math.min(
                            4000,
                            Math.max(800, dailyCalorieGoal || 2000),
                          ),
                        ]}
                        onValueChange={([next]) => {
                          setGoalEditedManually(true);
                          setDailyCalorieGoal(next);
                        }}
                        className="h-10 px-1 [&_[data-slot=slider-range]]:bg-lime-500 [&_[data-slot=slider-thumb]]:size-5 [&_[data-slot=slider-thumb]]:border-2 [&_[data-slot=slider-thumb]]:border-lime-600 [&_[data-slot=slider-thumb]]:bg-white [&_[data-slot=slider-thumb]]:shadow-md"
                      />
                      <div
                        className="flex justify-between text-[11px] text-muted-foreground"
                        aria-hidden="true"
                      >
                        <span>800 kcal</span>
                        <span>4,000 kcal</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="kcalio-card-enter space-y-4">
                  <div className="flex flex-wrap items-center gap-3 rounded-3xl border border-border/70 bg-accent/50 p-4">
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
                        {gender === Gender.WOMAN ? "Woman" : "Man"} Â· {computedAge ?? "â€”"} yrs Â·{" "}
                        {phoneNumber}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {/* Animated BMI Card */}
                    <div className="kcalio-hover-lift rounded-3xl border border-lime-500/25 bg-linear-to-br from-lime-400/10 to-transparent p-4 sm:p-5" style={{ animationDelay: "60ms" }}>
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
                      <div className="relative mx-auto mt-3 flex size-36 items-center justify-center">
                        <svg
                          viewBox="0 0 120 120"
                          className="absolute inset-0 size-full -rotate-90"
                          aria-hidden="true"
                          focusable="false"
                        >
                          <circle
                            cx="60"
                            cy="60"
                            r="52"
                            fill="none"
                            strokeWidth="10"
                            className="stroke-muted"
                          />
                          <circle
                            cx="60"
                            cy="60"
                            r="52"
                            fill="none"
                            strokeWidth="10"
                            strokeLinecap="round"
                            strokeDasharray="327"
                            strokeDashoffset={
                              327 - (327 * bmiMeterPercent) / 100
                            }
                            className="stroke-lime-500 transition-all duration-700 dark:drop-shadow-[0_0_8px_rgba(163,230,53,0.45)]"
                          />
                        </svg>
                        <p className="px-4 text-center font-mono text-3xl font-bold text-foreground">
                          {bmi !== null ? (
                            <AnimatedNumber target={bmi} decimals={1} />
                          ) : (
                            "â€”"
                          )}
                        </p>
                      </div>
                      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-linear-to-r from-lime-500 via-emerald-500 to-amber-500 transition-all duration-700"
                          style={{ width: `${bmiMeterPercent}%` }}
                        />
                      </div>
                      <p className="mt-1.5 text-[11px] text-muted-foreground">
                        Based on {heightNum} cm height &amp; {weightNum} kg
                        weight
                      </p>
                    </div>

                    {/* Animated BMR Card */}
                    <div className="kcalio-hover-lift rounded-3xl border border-border/70 bg-card p-4 shadow-sm sm:p-5" style={{ animationDelay: "120ms" }}>
                      <div className="flex items-center justify-between gap-2">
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
                        {bmr !== null ? <AnimatedNumber target={bmr} /> : "â€”"}
                        <span className="ml-1.5 text-sm font-normal text-muted-foreground">
                          kcal/day
                        </span>
                      </p>
                      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-lime-500 transition-all duration-700"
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
                  <div className="rounded-3xl border border-lime-500/30 bg-linear-to-br from-lime-400/15 via-accent/60 to-transparent p-4 sm:p-5">
                    <div className="flex items-start gap-3">
                      <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-lime-400 text-emerald-950 shadow-md shadow-lime-500/25">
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

            <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 bg-transparent px-5 pt-4 pb-2 sm:px-7">
              <div className="flex items-center gap-2">
                {step > 1 && (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isLoading}
                    onClick={() => {
                      setStep((prev) => (prev === 3 ? 2 : 1));
                    }}
                    className="h-11 gap-1.5 rounded-xl px-4"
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
                  className="h-11 rounded-xl px-3 text-muted-foreground hover:text-foreground"
                >
                  Skip
                </Button>
              </div>

              {step === 1 && (
                <Button
                  type="button"
                  onClick={handleNextFromStep1}
                  className="h-11 flex-1 gap-1.5 rounded-xl bg-lime-400 px-5 font-semibold text-emerald-950 shadow-md shadow-lime-500/25 transition hover:bg-lime-300 focus-visible:ring-2 focus-visible:ring-lime-500 focus-visible:ring-offset-2 sm:flex-none dark:shadow-lime-400/10"
                >
                  Continue
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Button>
              )}

              {step === 2 && (
                <Button
                  type="button"
                  onClick={handleNextFromStep2}
                  className="h-11 flex-1 gap-1.5 rounded-xl bg-lime-400 px-5 font-semibold text-emerald-950 shadow-md shadow-lime-500/25 transition hover:bg-lime-300 focus-visible:ring-2 focus-visible:ring-lime-500 focus-visible:ring-offset-2 sm:flex-none dark:shadow-lime-400/10"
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
                  className="h-11 flex-1 gap-1.5 rounded-xl bg-lime-400 px-5 font-semibold text-emerald-950 shadow-md shadow-lime-500/25 transition hover:bg-lime-300 focus-visible:ring-2 focus-visible:ring-lime-500 focus-visible:ring-offset-2 sm:flex-none dark:shadow-lime-400/10"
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
