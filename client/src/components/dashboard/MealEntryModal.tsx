"use client";

import { useState, type FormEvent } from "react";
import { BookmarkPlus, Flame, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Textarea } from "@/components/ui/textarea";
import {
  COOKING_STYLE_META,
  MEAL_PERIOD_META,
  MEAL_PERIOD_ORDER,
  calculateMealCalories,
  cn,
  formatKcal,
  inferFoodCategory,
} from "@/lib/utils";
import { createMealSchema } from "@/lib/validations";
import {
  useAddFoodMutation,
  useAddMealMutation,
  useUpdateMealMutation,
} from "@/store/api/mealsApi";
import type { CookingStyle, MealPeriod } from "@/types/enum";
import type { FoodItemDTO } from "@/types/food";
import type { MealLogDTO } from "@/types/meal";

export interface MealModalPrefill {
  foodName?: string;
  category?: string;
  grams?: number;
  kcalPer100g?: number;
  cookingStyle?: CookingStyle;
  period?: MealPeriod;
}

interface MealEntryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedDate: string;
  foods: FoodItemDTO[];
  editingMeal?: MealLogDTO | null;
  prefill?: MealModalPrefill | null;
}

const COOKING_STYLES: CookingStyle[] = [
  "LIGHT_JHOL",
  "STANDARD",
  "RICH_BHUNA",
];

function MealEntryForm({
  onClose,
  selectedDate,
  foods,
  editingMeal,
  prefill,
}: {
  onClose: () => void;
  selectedDate: string;
  foods: FoodItemDTO[];
  editingMeal?: MealLogDTO | null;
  prefill?: MealModalPrefill | null;
}) {
  const isEditing = Boolean(editingMeal);

  const [date, setDate] = useState(editingMeal?.date ?? selectedDate);
  const [period, setPeriod] = useState<MealPeriod>(
    editingMeal?.period ?? prefill?.period ?? "MIDDAY"
  );
  const [foodName, setFoodName] = useState(
    editingMeal?.foodName ?? prefill?.foodName ?? ""
  );
  const [category, setCategory] = useState(
    editingMeal?.category ?? prefill?.category ?? "Home-Cooked Meals"
  );
  const [grams, setGrams] = useState<number>(
    editingMeal?.grams ?? prefill?.grams ?? 150
  );
  const [kcalPer100g, setKcalPer100g] = useState<number>(
    editingMeal?.kcalPer100g ?? prefill?.kcalPer100g ?? 130
  );
  const [cookingStyle, setCookingStyle] = useState<CookingStyle>(
    editingMeal?.cookingStyle ?? prefill?.cookingStyle ?? "STANDARD"
  );
  const [notes, setNotes] = useState(editingMeal?.notes ?? "");
  const [saveAsPreset, setSaveAsPreset] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [addMeal, { isLoading: isAdding }] = useAddMealMutation();
  const [updateMeal, { isLoading: isUpdating }] = useUpdateMealMutation();
  const [addFood] = useAddFoodMutation();

  const isSubmitting = isAdding || isUpdating;
  const liveKcal = calculateMealCalories(grams, kcalPer100g, cookingStyle);

  function handleSelectPreset(presetName: string) {
    if (presetName === "__custom__") {
      return;
    }
    const found = foods.find((f) => f.name === presetName);
    if (found) {
      setFoodName(found.name);
      setCategory(found.category);
      setKcalPer100g(found.kcalPer100g);
      setCookingStyle(found.defaultCookingStyle);
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);

    const resolvedCategory = category.trim() || inferFoodCategory(foodName);
    const parsed = createMealSchema.safeParse({
      date,
      period,
      foodName,
      category: resolvedCategory,
      grams,
      kcalPer100g,
      cookingStyle,
      notes: notes.trim() || undefined,
    });

    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message || "Please check meal inputs.");
      return;
    }

    try {
      if (isEditing && editingMeal) {
        await updateMeal({
          id: editingMeal.id,
          ...parsed.data,
        }).unwrap();
        toast.success(`Updated ${parsed.data.foodName} (${formatKcal(liveKcal)} kcal)`);
      } else {
        await addMeal(parsed.data).unwrap();
        if (saveAsPreset) {
          await addFood({
            name: parsed.data.foodName,
            category: resolvedCategory,
            kcalPer100g: parsed.data.kcalPer100g,
            defaultCookingStyle: parsed.data.cookingStyle,
          }).unwrap();
        }
        toast.success(
          `Added ${parsed.data.foodName} (${formatKcal(liveKcal)} kcal)`
        );
      }
      onClose();
    } catch (err: unknown) {
      const msg =
        (err as { data?: { error?: string } })?.data?.error ||
        "Failed to save meal entry.";
      setErrorMsg(msg);
      toast.error(msg);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {errorMsg && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
        >
          {errorMsg}
        </div>
      )}

      {foods.length > 0 && (
        <div className="space-y-1.5">
          <Label htmlFor="meal-preset-select">Quick-Fill from Food Library</Label>
          <Select onValueChange={handleSelectPreset}>
            <SelectTrigger id="meal-preset-select" className="h-9 w-full">
              <SelectValue placeholder="Pick a Bangladeshi or saved preset..." />
            </SelectTrigger>
            <SelectContent>
              {foods.map((item) => (
                <SelectItem key={item.id} value={item.name}>
                  {item.name} — {item.kcalPer100g} kcal/100g
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="meal-date-input">Date</Label>
          <Input
            id="meal-date-input"
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="h-9"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="meal-period-select">Meal Period</Label>
          <Select
            value={period}
            onValueChange={(val) => setPeriod(val as MealPeriod)}
          >
            <SelectTrigger id="meal-period-select" className="h-9 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MEAL_PERIOD_ORDER.map((p) => (
                <SelectItem key={p} value={p}>
                  {MEAL_PERIOD_META[p].label} ({MEAL_PERIOD_META[p].timeHint})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="meal-food-name">Food Name</Label>
          <Input
            id="meal-food-name"
            required
            placeholder="e.g. Mach Curry (Rui)"
            value={foodName}
            onChange={(e) => {
              const val = e.target.value;
              setFoodName(val);
              if (!isEditing && val.trim().length > 2) {
                setCategory(inferFoodCategory(val));
              }
            }}
            className="h-9"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="meal-category">Food Category</Label>
          <Input
            id="meal-category"
            placeholder="e.g. Fish & Protein"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="h-9"
          />
        </div>
      </div>

      <div className="space-y-2 rounded-lg border border-border/70 bg-muted/30 p-3">
        <div className="flex items-center justify-between">
          <Label htmlFor="meal-grams">Portion Weight (g)</Label>
          <span className="font-mono text-xs font-semibold text-primary">
            {grams}g
          </span>
        </div>
        <Slider
          aria-label="Portion grams slider"
          min={10}
          max={500}
          step={5}
          value={[Math.min(500, Math.max(10, grams))]}
          onValueChange={([v]) => setGrams(v)}
        />
        <div className="grid grid-cols-2 gap-3 pt-1">
          <div className="space-y-1">
            <Label htmlFor="meal-grams" className="text-xs">
              Grams
            </Label>
            <Input
              id="meal-grams"
              type="number"
              min={1}
              max={5000}
              required
              value={grams}
              onChange={(e) => setGrams(Math.max(1, Number(e.target.value) || 0))}
              className="h-8 font-mono"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="meal-kcal-per-100g" className="text-xs">
              kcal / 100g
            </Label>
            <Input
              id="meal-kcal-per-100g"
              type="number"
              min={0}
              max={1000}
              required
              value={kcalPer100g}
              onChange={(e) =>
                setKcalPer100g(Math.max(0, Number(e.target.value) || 0))
              }
              className="h-8 font-mono"
            />
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        <span className="block text-sm font-medium">Cooking Oil Richness</span>
        <div className="grid grid-cols-3 gap-2">
          {COOKING_STYLES.map((style) => {
            const meta = COOKING_STYLE_META[style];
            const active = cookingStyle === style;
            return (
              <button
                key={style}
                type="button"
                onClick={() => setCookingStyle(style)}
                className={cn(
                  "rounded-lg border px-2.5 py-2 text-center text-xs transition-colors",
                  active
                    ? "border-primary bg-primary/10 font-semibold text-primary"
                    : "border-border bg-background text-muted-foreground hover:bg-muted/50"
                )}
              >
                {meta.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="meal-notes">Notes (optional)</Label>
        <Textarea
          id="meal-notes"
          rows={2}
          placeholder="e.g. 1 cup steamed rice with light gravy"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>

      {!isEditing && (
        <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
          <input
            type="checkbox"
            checked={saveAsPreset}
            onChange={(e) => setSaveAsPreset(e.target.checked)}
            className="size-4 rounded border-border accent-primary"
          />
          <BookmarkPlus className="size-3.5 text-primary" aria-hidden="true" />
          Also save &ldquo;{foodName || "this food"}&rdquo; to personal food presets
        </label>
      )}

      <div className="flex items-center justify-between rounded-lg border border-primary/25 bg-primary/8 px-3.5 py-2.5">
        <span className="flex items-center gap-1.5 text-xs font-medium text-foreground">
          <Flame className="size-4 text-primary" aria-hidden="true" />
          Calculated Meal Total
        </span>
        <span className="text-lg font-bold text-primary tabular-nums">
          {formatKcal(liveKcal)} kcal
        </span>
      </div>

      <DialogFooter className="mt-2">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Saving...
            </>
          ) : isEditing ? (
            "Save Changes"
          ) : (
            "Add Meal Entry"
          )}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function MealEntryModal({
  open,
  onOpenChange,
  selectedDate,
  foods,
  editingMeal,
  prefill,
}: MealEntryModalProps) {
  const formKey = `${open ? "open" : "closed"}-${editingMeal?.id ?? "new"}-${
    prefill?.foodName ?? ""
  }-${prefill?.grams ?? ""}-${prefill?.cookingStyle ?? ""}-${selectedDate}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {editingMeal ? "Edit Meal Entry" : "Log a Meal Entry"}
          </DialogTitle>
          <DialogDescription>
            Adjust portion grams and oil richness for an accurate calorie total.
          </DialogDescription>
        </DialogHeader>

        <MealEntryForm
          key={formKey}
          onClose={() => onOpenChange(false)}
          selectedDate={selectedDate}
          foods={foods}
          editingMeal={editingMeal}
          prefill={prefill}
        />
      </DialogContent>
    </Dialog>
  );
}
