"use client";

import { useState, type FormEvent } from "react";
import {
  Check,
  Loader2,
  PlusCircle,
  Search,
  Send,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { FoodImage } from "@/components/dashboard/FoodImage";
import { Badge } from "@/components/ui/badge";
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
import { QueryErrorState } from "@/components/ui/query-error-state";
import { SkeletonListRow, SkeletonRegion } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  COOKING_STYLE_META,
  calculateMealCalories,
  cn,
  formatKcal,
  getCurrentSlotKey,
} from "@/lib/utils";
import { createFoodRequestSchema, createMealSchema } from "@/lib/validations";
import { useCursorPagination } from "@/hooks/useCursorPagination";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useAppSelector } from "@/store";
import {
  useAddMealMutation,
  useCreateFoodRequestMutation,
  useGetFoodsQuery,
  useGetMealSlotsQuery,
  useGetMyFoodRequestsQuery,
  useLazyGetFoodsQuery,
  useUpdateMealMutation,
} from "@/store/api/mealsApi";
import { CookingStyle, FoodRequestStatus, type MealPeriod } from "@/types/enum";
import type { FoodItemDTO } from "@/types/food";
import type { MealLogDTO } from "@/types/meal";

export interface MealModalPrefill {
  foodItemId?: string;
  foodName?: string;
  category?: string;
  grams?: number;
  kcalPer100g?: number;
  cookingStyle?: CookingStyle;
  period?: MealPeriod;
}

interface MealEntryModalProps {
  open: boolean;
  onClose?: () => void;
  onOpenChange?: (open: boolean) => void;
  selectedDate: string;
  foods: FoodItemDTO[];
  editingMeal: MealLogDTO | null;
  prefill?: MealModalPrefill | null;
}

const COOKING_STYLES: CookingStyle[] = [
  CookingStyle.LIGHT_JHOL,
  CookingStyle.STANDARD,
  CookingStyle.RICH_BHUNA,
];

const REQUEST_STATUS_STYLE: Record<FoodRequestStatus, string> = {
  [FoodRequestStatus.PENDING]:
    "border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300",
  [FoodRequestStatus.APPROVED]:
    "border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  [FoodRequestStatus.REJECTED]:
    "border-rose-500/30 bg-rose-500/15 text-rose-700 dark:text-rose-300",
};

function MealEntryModalForm({
  onClose,
  selectedDate,
  foods,
  editingMeal,
  prefill,
}: {
  onClose: () => void;
  selectedDate: string;
  foods: FoodItemDTO[];
  editingMeal: MealLogDTO | null;
  prefill?: MealModalPrefill | null;
}) {
  const isEditing = Boolean(editingMeal);
  const [activeTab, setActiveTab] = useState<"log" | "request" | "mine">("log");

  const initialMatchedFood =
    (editingMeal?.foodItemId
      ? foods.find((f) => f.id === editingMeal.foodItemId)
      : undefined) ??
    (prefill?.foodItemId
      ? foods.find((f) => f.id === prefill.foodItemId)
      : undefined) ??
    foods.find(
      (f) =>
        f.name.toLowerCase() ===
        (editingMeal?.foodName ?? prefill?.foodName ?? "").toLowerCase()
    ) ??
    null;

  const user = useAppSelector((state) => state.user.user);
  const { data: slotsData } = useGetMealSlotsQuery();
  const slots = slotsData?.slots ?? [];

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedFood, setSelectedFood] = useState<FoodItemDTO | null>(
    initialMatchedFood
  );
  const [date, setDate] = useState(editingMeal?.date ?? selectedDate);
  const [period, setPeriod] = useState<MealPeriod>(
    editingMeal?.slot ??
      editingMeal?.period ??
      prefill?.period ??
      getCurrentSlotKey(slots, user?.timezone)
  );
  const [grams, setGrams] = useState<number>(
    editingMeal?.grams ?? prefill?.grams ?? 150
  );
  const [cookingStyle, setCookingStyle] = useState<CookingStyle>(
    editingMeal?.cookingStyle ??
      prefill?.cookingStyle ??
      initialMatchedFood?.defaultCookingStyle ??
      CookingStyle.STANDARD
  );
  const [notes, setNotes] = useState(editingMeal?.notes ?? "");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Request Food state
  const [reqName, setReqName] = useState("");
  const [reqCategory, setReqCategory] = useState("");
  const [reqKcal, setReqKcal] = useState("");
  const [reqNote, setReqNote] = useState("");
  const [reqImage, setReqImage] = useState<File | null>(null);
  const [reqError, setReqError] = useState<string | null>(null);

  const debouncedSearch = useDebouncedValue(searchTerm, 300).trim();
  const effectiveSearch = debouncedSearch.length >= 2 ? debouncedSearch : "";
  const {
    data: searchedFoodsData,
    isFetching: isSearching,
    isError: isFoodsError,
    refetch: refetchFoods,
  } = useGetFoodsQuery(
    effectiveSearch ? { search: effectiveSearch, limit: 30 } : { limit: 30 }
  );
  const [fetchMoreFoods, { isFetching: isLoadingMoreFoods }] =
    useLazyGetFoodsQuery();
  const {
    items: catalogFoods,
    nextCursor: foodsNextCursor,
    appendPage: appendFoodsPage,
  } = useCursorPagination(
    searchedFoodsData?.foods ?? foods,
    searchedFoodsData?.nextCursor,
    effectiveSearch
  );
  const {
    data: myRequestsData,
    isLoading: isLoadingMyRequests,
    isError: isMyRequestsError,
    refetch: refetchMyRequests,
  } = useGetMyFoodRequestsQuery();

  const [addMeal, { isLoading: isAdding }] = useAddMealMutation();
  const [updateMeal, { isLoading: isUpdating }] = useUpdateMealMutation();
  const [createFoodRequest, { isLoading: isSubmittingRequest }] =
    useCreateFoodRequestMutation();

  async function handleLoadMoreFoods() {
    if (!foodsNextCursor) return;
    try {
      const res = await fetchMoreFoods({
        ...(effectiveSearch ? { search: effectiveSearch } : {}),
        cursor: foodsNextCursor,
        limit: 30,
      }).unwrap();
      appendFoodsPage(res.foods, res.nextCursor);
    } catch {
      toast.error("Could not load more foods.");
    }
  }
  const activeKcalPer100g =
    selectedFood?.kcalPer100g ?? editingMeal?.kcalPer100g ?? 0;
  const liveKcal = calculateMealCalories(grams, activeKcalPer100g, cookingStyle);
  const isSubmitting = isAdding || isUpdating;

  function handlePickFood(food: FoodItemDTO) {
    setSelectedFood(food);
    setCookingStyle(food.defaultCookingStyle);
    setErrorMsg(null);
  }

  function handleOpenRequestWithSearch() {
    setReqName(searchTerm.trim());
    setReqError(null);
    setActiveTab("request");
  }

  async function handleSubmitMeal(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);

    if (isEditing && editingMeal) {
      try {
        await updateMeal({
          id: editingMeal.id,
          date,
          period,
          ...(selectedFood ? { foodItemId: selectedFood.id } : {}),
          grams,
          cookingStyle,
          notes: notes.trim() || undefined,
        }).unwrap();
        toast.success(
          `Updated ${selectedFood?.name ?? editingMeal.foodName} (${formatKcal(liveKcal)} kcal)`
        );
        onClose();
      } catch (err: unknown) {
        const msg =
          (err as { data?: { error?: string } })?.data?.error ||
          "Failed to update meal entry.";
        setErrorMsg(msg);
        toast.error(msg);
      }
      return;
    }

    if (!selectedFood) {
      setErrorMsg("Please select a food from the catalog.");
      return;
    }

    const parsed = createMealSchema.safeParse({
      date,
      period,
      foodItemId: selectedFood.id,
      grams,
      cookingStyle,
      notes: notes.trim() || undefined,
    });

    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message || "Please check meal inputs."
      );
      return;
    }

    try {
      await addMeal(parsed.data).unwrap();
      toast.success(
        `Added ${selectedFood.name} (${formatKcal(liveKcal)} kcal)`
      );
      onClose();
    } catch (err: unknown) {
      const msg =
        (err as { data?: { error?: string } })?.data?.error ||
        "Failed to save meal entry.";
      setErrorMsg(msg);
      toast.error(msg);
    }
  }

  async function handleSubmitFoodRequest(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setReqError(null);

    const parsed = createFoodRequestSchema.safeParse({
      name: reqName,
      category: reqCategory.trim() || undefined,
      note: reqNote.trim() || undefined,
      suggestedKcalPer100g: reqKcal.trim() ? Number(reqKcal) : undefined,
    });

    if (!parsed.success) {
      setReqError(
        parsed.error.issues[0]?.message || "Please check your request fields."
      );
      return;
    }

    const fd = new FormData();
    fd.append("name", parsed.data.name);
    if (parsed.data.category) fd.append("category", parsed.data.category);
    if (parsed.data.note) fd.append("note", parsed.data.note);
    if (parsed.data.suggestedKcalPer100g !== undefined) {
      fd.append(
        "suggestedKcalPer100g",
        String(parsed.data.suggestedKcalPer100g)
      );
    }
    if (reqImage) {
      fd.append("image", reqImage);
    }

    try {
      await createFoodRequest(fd).unwrap();
      toast.success(
        `Submitted request for "${parsed.data.name}". An admin will review it soon.`
      );
      setReqName("");
      setReqCategory("");
      setReqKcal("");
      setReqNote("");
      setReqImage(null);
      setActiveTab("mine");
    } catch (err: unknown) {
      const msg =
        (err as { data?: { error?: string } })?.data?.error ||
        "Could not submit food request.";
      setReqError(msg);
      toast.error(msg);
    }
  }

  const myRequests = myRequestsData?.requests ?? [];

  return (
    <Tabs
      value={activeTab}
      onValueChange={(v) => setActiveTab(v as "log" | "request" | "mine")}
      className="space-y-4"
    >
      {!isEditing && (
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="log">Log Meal</TabsTrigger>
          <TabsTrigger value="request">Request Food</TabsTrigger>
          <TabsTrigger value="mine">
            My Requests ({myRequests.length})
          </TabsTrigger>
        </TabsList>
      )}

      <TabsContent value="log" className="mt-0">
        <form onSubmit={handleSubmitMeal} className="space-y-4">
          {errorMsg && (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
              {errorMsg}
            </div>
          )}

          {/* Searchable Global Catalog Picker */}
          <div className="space-y-2">
            <Label htmlFor="food-search">Search Global Food Catalog</Label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="food-search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search rice, ilish, dal, chicken..."
                className="pl-8"
              />
            </div>

            <div className="max-h-44 space-y-1.5 overflow-y-auto rounded-lg border border-border/70 bg-muted/20 p-2">
              {isFoodsError ? (
                <QueryErrorState
                  title="Unable to search foods"
                  onRetry={() => void refetchFoods()}
                  compact
                />
              ) : isSearching && catalogFoods.length === 0 ? (
                <SkeletonRegion label="Searching catalog" className="space-y-1.5">
                  <SkeletonListRow />
                  <SkeletonListRow />
                  <SkeletonListRow />
                </SkeletonRegion>
              ) : catalogFoods.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-4 text-center">
                  <p className="text-xs text-muted-foreground">
                    No matching foods found in the catalog.
                  </p>
                  {!isEditing && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={handleOpenRequestWithSearch}
                      className="gap-1.5"
                    >
                      <PlusCircle className="size-3.5" aria-hidden="true" />
                      Request this food
                    </Button>
                  )}
                </div>
              ) : (
                catalogFoods.map((food) => {
                  const isSelected = selectedFood?.id === food.id;
                  return (
                    <button
                      key={food.id}
                      type="button"
                      onClick={() => handlePickFood(food)}
                      className={cn(
                        "flex w-full items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left transition-colors",
                        isSelected
                          ? "border-primary bg-primary/10"
                          : "border-transparent bg-card hover:border-border"
                      )}
                    >
                      <FoodImage
                        src={food.thumbUrl ?? food.imageUrl}
                        alt={food.name}
                        className="size-9"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">
                          {food.name}
                        </p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {food.category} · {food.kcalPer100g} kcal/100g · P{" "}
                          {food.proteinPer100g}g / C {food.carbsPer100g}g / F{" "}
                          {food.fatPer100g}g
                        </p>
                      </div>
                      {isSelected && (
                        <Check
                          className="size-4 shrink-0 text-primary"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })
              )}
              {foodsNextCursor && (
                <div className="pt-1 flex justify-center">
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    disabled={isLoadingMoreFoods}
                    onClick={handleLoadMoreFoods}
                  >
                    {isLoadingMoreFoods && (
                      <Loader2
                        className="mr-1.5 size-3 animate-spin"
                        aria-hidden="true"
                      />
                    )}
                    Load more foods
                  </Button>
                </div>
              )}
            </div>
          </div>

          {selectedFood ? (
            <div className="flex items-center gap-3 rounded-lg border border-primary/25 bg-primary/5 px-3 py-2">
              <FoodImage
                src={selectedFood.thumbUrl ?? selectedFood.imageUrl}
                alt={selectedFood.name}
                className="size-10"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-foreground">
                  {selectedFood.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {selectedFood.kcalPer100g} kcal per 100g · Server-verified
                  nutrition
                </p>
              </div>
            </div>
          ) : isEditing && editingMeal ? (
            <div className="flex items-center gap-3 rounded-lg border border-border/70 bg-muted/30 px-3 py-2">
              <FoodImage
                src={editingMeal.foodImageUrl}
                alt={editingMeal.foodName}
                className="size-10"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-foreground">
                  {editingMeal.foodName}
                </p>
                <p className="text-xs text-muted-foreground">
                  Historical snapshot ({editingMeal.kcalPer100g} kcal/100g)
                </p>
              </div>
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="meal-date">Date</Label>
              <Input
                id="meal-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="meal-period">Meal Slot</Label>
              <Select
                value={period}
                onValueChange={(v) => setPeriod(v as MealPeriod)}
              >
                <SelectTrigger id="meal-period">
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

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="meal-grams">Portion Size (grams)</Label>
              <Input
                id="meal-grams"
                type="number"
                min={1}
                max={5000}
                value={grams}
                onChange={(e) =>
                  setGrams(Math.max(1, Number(e.target.value) || 0))
                }
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="meal-style">Cooking Style</Label>
              <Select
                value={cookingStyle}
                onValueChange={(v) => setCookingStyle(v as CookingStyle)}
              >
                <SelectTrigger id="meal-style">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {COOKING_STYLES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {COOKING_STYLE_META[s].label} (×
                      {COOKING_STYLE_META[s].multiplier})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="meal-notes">Notes (optional)</Label>
            <Textarea
              id="meal-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Homemade with mustard oil"
              rows={2}
              maxLength={300}
            />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-primary/25 bg-primary/8 px-3.5 py-2.5">
            <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
              Calculated Meal Calories
            </span>
            <span className="text-lg font-bold tracking-tight text-foreground tabular-nums">
              {formatKcal(liveKcal)} kcal
            </span>
          </div>

          <DialogFooter className="pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && (
                <Loader2 className="mr-2 size-4 animate-spin" />
              )}
              {isEditing ? "Save Changes" : "Add Meal"}
            </Button>
          </DialogFooter>
        </form>
      </TabsContent>

      <TabsContent value="request" className="mt-0">
        <form onSubmit={handleSubmitFoodRequest} className="space-y-3.5">
          {reqError && (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
              {reqError}
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="req-food-name">Food Name</Label>
            <Input
              id="req-food-name"
              value={reqName}
              onChange={(e) => setReqName(e.target.value)}
              placeholder="e.g. Kacchi Biryani (Mutton)"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="req-category">Category (optional)</Label>
              <Input
                id="req-category"
                value={reqCategory}
                onChange={(e) => setReqCategory(e.target.value)}
                placeholder="e.g. Grains & Rice"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="req-kcal">Suggested kcal/100g (optional)</Label>
              <Input
                id="req-kcal"
                type="number"
                min={0}
                max={1000}
                value={reqKcal}
                onChange={(e) => setReqKcal(e.target.value)}
                placeholder="e.g. 210"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="req-image">Photo (optional, JPEG/PNG/WebP)</Label>
            <Input
              id="req-image"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setReqImage(e.target.files?.[0] ?? null)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="req-note">Note for Admin (optional)</Label>
            <Textarea
              id="req-note"
              value={reqNote}
              onChange={(e) => setReqNote(e.target.value)}
              placeholder="Serving details, brand, or recipe notes"
              rows={2}
              maxLength={300}
            />
          </div>

          <DialogFooter className="pt-1">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmittingRequest} className="gap-1.5">
              {isSubmittingRequest ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Send className="size-4" aria-hidden="true" />
              )}
              Submit Request
            </Button>
          </DialogFooter>
        </form>
      </TabsContent>

      <TabsContent value="mine" className="mt-0 space-y-3">
        {isLoadingMyRequests ? (
          <SkeletonRegion label="Loading your requests" className="space-y-2">
            <SkeletonListRow />
            <SkeletonListRow />
          </SkeletonRegion>
        ) : isMyRequestsError ? (
          <QueryErrorState
            title="Unable to load your requests"
            onRetry={() => void refetchMyRequests()}
            compact
          />
        ) : myRequests.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
            You haven&apos;t requested any foods yet.
          </div>
        ) : (
          <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
            {myRequests.map((req) => (
              <div
                key={req.id}
                className="flex items-start gap-3 rounded-xl border border-border/70 bg-muted/20 p-3"
              >
                <FoodImage
                  src={req.thumbUrl ?? req.imageUrl}
                  alt={req.name}
                  className="size-10"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {req.name}
                    </p>
                    <Badge
                      variant="outline"
                      className={cn("text-[10px]", REQUEST_STATUS_STYLE[req.status])}
                    >
                      {req.status}
                    </Badge>
                  </div>
                  {req.category && (
                    <p className="text-[11px] text-muted-foreground">
                      {req.category}
                      {req.suggestedKcalPer100g != null
                        ? ` · Suggested ${req.suggestedKcalPer100g} kcal/100g`
                        : ""}
                    </p>
                  )}
                  {req.rejectionReason && (
                    <p className="rounded-md bg-rose-500/10 px-2 py-1 text-xs text-rose-700 dark:text-rose-300">
                      Reason: {req.rejectionReason}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </TabsContent>
    </Tabs>
  );
}

export function MealEntryModal({
  open,
  onClose,
  onOpenChange,
  selectedDate,
  foods,
  editingMeal,
  prefill,
}: MealEntryModalProps) {
  const modalKey = `${editingMeal?.id ?? "new"}-${prefill?.foodName ?? ""}-${selectedDate}-${open}`;
  const handleClose = () => {
    onClose?.();
    onOpenChange?.(false);
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && handleClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {editingMeal ? "Edit Meal Entry" : "Log a Meal or Request Food"}
          </DialogTitle>
          <DialogDescription>
            Choose a verified food from the global catalog, or request a new
            food to be reviewed by an administrator.
          </DialogDescription>
        </DialogHeader>

        {open && (
          <MealEntryModalForm
            key={modalKey}
            onClose={handleClose}
            selectedDate={selectedDate}
            foods={foods}
            editingMeal={editingMeal}
            prefill={prefill}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
