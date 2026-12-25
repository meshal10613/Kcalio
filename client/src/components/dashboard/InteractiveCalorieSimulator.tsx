"use client";

import { useState } from "react";
import { Flame, PlusCircle, SlidersHorizontal, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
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
import { Slider } from "@/components/ui/slider";
import {
  COOKING_STYLE_META,
  calculateMealCalories,
  cn,
  formatKcal,
  getCurrentSlotKey,
  inferFoodCategory,
} from "@/lib/utils";
import { useAppSelector } from "@/store";
import {
  useAddMealMutation,
  useGetMealSlotsQuery,
} from "@/store/api/mealsApi";
import { CookingStyle, type MealPeriod } from "@/types/enum";
import type { FoodItemDTO } from "@/types/food";

interface InteractiveCalorieSimulatorProps {
  foods: FoodItemDTO[];
  selectedDate: string;
  currentTotalKcal: number;
  dailyGoal: number;
  onPrefillModal?: (prefill: {
    foodItemId?: string;
    foodName: string;
    category: string;
    grams: number;
    kcalPer100g: number;
    cookingStyle: CookingStyle;
    period: MealPeriod;
  }) => void;
}

const COOKING_STYLES: CookingStyle[] = [
  CookingStyle.LIGHT_JHOL,
  CookingStyle.STANDARD,
  CookingStyle.RICH_BHUNA,
];

const FALLBACK_PRESETS = [
  {
    id: "fallback-mach",
    name: "রুই মাছের ঝোল (Rui Fish Curry)",
    category: "Fish & Protein",
    kcalPer100g: 160,
    defaultCookingStyle: CookingStyle.STANDARD,
  },
  {
    id: "fallback-rice",
    name: "সাদা ভাত (Cooked White Rice)",
    category: "Grains & Rice",
    kcalPer100g: 130,
    defaultCookingStyle: CookingStyle.STANDARD,
  },
  {
    id: "fallback-kola",
    name: "কাঁচকলা তরকারি (Kola Torkari)",
    category: "Vegetables & Torkari",
    kcalPer100g: 90,
    defaultCookingStyle: CookingStyle.LIGHT_JHOL,
  },
];

export function InteractiveCalorieSimulator({
  foods,
  selectedDate,
  currentTotalKcal,
  dailyGoal,
  onPrefillModal,
}: InteractiveCalorieSimulatorProps) {
  const options = foods.length > 0 ? foods : FALLBACK_PRESETS;
  const defaultFood =
    options.find(
      (f) =>
        f.name.toLowerCase().includes("mach") ||
        f.name.toLowerCase().includes("rui")
    ) ?? options[0];

  const [selectedFoodName, setSelectedFoodName] = useState<string>(
    defaultFood?.name ?? "রুই মাছের ঝোল (Rui Fish Curry)"
  );
  const [grams, setGrams] = useState<number>(150);
  const [kcalPer100g, setKcalPer100g] = useState<number>(
    defaultFood?.kcalPer100g ?? 160
  );
  const [cookingStyle, setCookingStyle] = useState<CookingStyle>(
    defaultFood?.defaultCookingStyle ?? CookingStyle.STANDARD
  );
  const user = useAppSelector((state) => state.user.user);
  const { data: slotsData } = useGetMealSlotsQuery();
  const slots = slotsData?.slots ?? [];
  const [period, setPeriod] = useState<MealPeriod>(() =>
    getCurrentSlotKey(slots, user?.timezone)
  );

  const [addMeal, { isLoading: isSaving }] = useAddMealMutation();

  const matchedFood = options.find((f) => f.name === selectedFoodName);
  const activeCategory =
    matchedFood?.category ?? inferFoodCategory(selectedFoodName);

  const baseKcal = Math.round((grams / 100) * kcalPer100g);
  const simulatedKcal = calculateMealCalories(grams, kcalPer100g, cookingStyle);
  const oilDelta = simulatedKcal - baseKcal;
  const projectedTotal = currentTotalKcal + simulatedKcal;
  const projectedPct =
    dailyGoal > 0 ? Math.round((projectedTotal / dailyGoal) * 100) : 0;

  function handlePresetChange(foodName: string) {
    setSelectedFoodName(foodName);
    const found = options.find((f) => f.name === foodName);
    if (found) {
      setKcalPer100g(found.kcalPer100g);
      setCookingStyle(found.defaultCookingStyle);
    }
  }

  async function handleQuickLog() {
    if (!matchedFood || !("createdById" in matchedFood)) {
      toast.info("Select a food from the catalog to log a meal.");
      return;
    }
    try {
      await addMeal({
        date: selectedDate,
        period,
        foodItemId: matchedFood.id,
        grams,
        cookingStyle,
        notes: `Logged via Simulator (${COOKING_STYLE_META[cookingStyle].shortLabel})`,
      }).unwrap();
      toast.success(
        `Logged ${grams}g ${selectedFoodName} (${formatKcal(simulatedKcal)} kcal)`
      );
    } catch (err: unknown) {
      const msg =
        (err as { data?: { error?: string } })?.data?.error ||
        "Could not save simulated meal.";
      toast.error(msg);
    }
  }

  return (
    <Card className="border-border/60 bg-card kcalio-hover-lift">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400">
              <SlidersHorizontal className="size-4.5" aria-hidden="true" />
            </div>
            <div>
              <CardTitle className="text-base font-semibold">
                Portion &amp; Curry Richness Simulator
              </CardTitle>
              <CardDescription>
                Preview gram portions and cooking-oil impact before saving to{" "}
                {selectedDate}
              </CardDescription>
            </div>
          </div>
          <Badge variant="secondary" className="gap-1 font-mono text-xs">
            <Sparkles className="size-3 text-primary" aria-hidden="true" />
            Live Preview
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="sim-food-select">Bangladeshi / Home Food Preset</Label>
            <Select value={selectedFoodName} onValueChange={handlePresetChange}>
              <SelectTrigger id="sim-food-select" className="h-9 w-full">
                <SelectValue placeholder="Choose a food preset" />
              </SelectTrigger>
              <SelectContent>
                {options.map((food) => (
                  <SelectItem key={food.id} value={food.name}>
                    {food.name} ({food.kcalPer100g} kcal/100g)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="sim-period-select">Target Meal Period</Label>
            <Select
              value={period}
              onValueChange={(val) => setPeriod(val as MealPeriod)}
            >
              <SelectTrigger id="sim-period-select" className="h-9 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {slots.map((s) => (
                  <SelectItem key={s.key} value={s.key}>
                    {s.label} ({s.timeRange})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Cooking Style Segmented Toggle */}
        <div className="space-y-2">
          <span
            id="sim-style-label"
            className="block text-sm font-medium text-foreground"
          >
            Cooking-Oil Richness Preset
          </span>
          <div
            role="radiogroup"
            aria-labelledby="sim-style-label"
            className="grid grid-cols-1 gap-2 sm:grid-cols-3"
          >
            {COOKING_STYLES.map((styleKey) => {
              const meta = COOKING_STYLE_META[styleKey];
              const active = cookingStyle === styleKey;
              return (
                <button
                  key={styleKey}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setCookingStyle(styleKey)}
                  className={cn(
                    "flex flex-col items-start rounded-xl border p-3 text-left transition-all focus-visible:outline-2 focus-visible:outline-ring",
                    active
                      ? "border-primary bg-primary/8 shadow-sm ring-1 ring-primary/30"
                      : "border-border/70 bg-background/50 hover:border-border hover:bg-muted/40"
                  )}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-foreground">
                      {meta.label}
                    </span>
                    <span
                      className={cn(
                        "rounded-xl px-1.5 py-0.5 font-mono text-[10px] font-semibold",
                        active
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      {meta.multiplier}x
                    </span>
                  </div>
                  <span className="mt-1 text-[11px] text-muted-foreground">
                    {meta.description}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Gram Slider & Base Kcal Input */}
        <div className="grid grid-cols-1 gap-4 rounded-xl border border-border/60 bg-muted/30 p-4 md:grid-cols-12 md:items-center">
          <div className="space-y-2.5 md:col-span-7">
            <div className="flex items-center justify-between">
              <Label htmlFor="sim-grams-input">Portion Weight (grams)</Label>
              <span className="font-mono text-sm font-semibold text-primary">
                {grams}g
              </span>
            </div>
            <Slider
              aria-label="Portion weight in grams"
              min={15}
              max={500}
              step={5}
              value={[Math.min(500, Math.max(15, grams))]}
              onValueChange={([val]) => setGrams(val)}
            />
            <div className="flex justify-between text-[11px] text-muted-foreground">
              <span>15g (Taste)</span>
              <span>150g (Bowl)</span>
              <span>300g (Full Plate)</span>
              <span>500g</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 md:col-span-5">
            <div className="space-y-1.5">
              <Label htmlFor="sim-grams-input" className="text-xs">
                Exact Grams
              </Label>
              <Input
                id="sim-grams-input"
                type="number"
                min={1}
                max={5000}
                value={grams}
                onChange={(e) => setGrams(Math.max(1, Number(e.target.value) || 0))}
                className="h-9 font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sim-kcal100-input" className="text-xs">
                Base kcal/100g
              </Label>
              <Input
                id="sim-kcal100-input"
                type="number"
                min={0}
                max={1000}
                value={kcalPer100g}
                onChange={(e) =>
                  setKcalPer100g(Math.max(0, Number(e.target.value) || 0))
                }
                className="h-9 font-mono"
              />
            </div>
          </div>
        </div>

        {/* Live Output & Action Bar */}
        <div className="flex flex-col gap-4 rounded-xl border border-primary/20 bg-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Flame className="size-4 text-primary" aria-hidden="true" />
              <span className="text-sm font-medium text-muted-foreground">
                Simulated Portion Impact:
              </span>
              <span className="text-xl font-bold tracking-tight text-foreground tabular-nums">
                {formatKcal(simulatedKcal)} kcal
              </span>
              {oilDelta !== 0 && (
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-xs font-medium",
                    oilDelta > 0
                      ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                      : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  )}
                >
                  {oilDelta > 0 ? `+${oilDelta}` : oilDelta} kcal oil adjustment
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              If logged today, daily total becomes{" "}
              <span className="font-semibold text-foreground">
                {formatKcal(projectedTotal)} kcal
              </span>{" "}
              ({projectedPct}% of {formatKcal(dailyGoal)} kcal goal).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onPrefillModal && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  onPrefillModal({
                    foodName: selectedFoodName,
                    category: activeCategory,
                    grams,
                    kcalPer100g,
                    cookingStyle,
                    period,
                  })
                }
              >
                Customize in Modal
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              disabled={isSaving}
              onClick={handleQuickLog}
              className="gap-1.5"
            >
              <PlusCircle className="size-4" aria-hidden="true" />
              {isSaving ? "Logging..." : "Log This Portion"}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
