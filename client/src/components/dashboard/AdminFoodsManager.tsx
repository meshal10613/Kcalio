"use client";

import { useState, type FormEvent } from "react";
import {
  Archive,
  CheckCircle2,
  Loader2,
  Pencil,
  Plus,
  Search,
  UtensilsCrossed,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { FoodImage } from "@/components/dashboard/FoodImage";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { useCursorPagination } from "@/hooks/useCursorPagination";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { cn } from "@/lib/utils";
import { useGetCategoriesQuery } from "@/store/api/categoriesApi";
import {
  useApproveFoodRequestMutation,
  useArchiveAdminFoodMutation,
  useCreateAdminFoodMutation,
  useGetAdminFoodRequestsQuery,
  useGetAdminFoodsQuery,
  useLazyGetAdminFoodRequestsQuery,
  useLazyGetAdminFoodsQuery,
  useRejectFoodRequestMutation,
  useUpdateAdminFoodMutation,
} from "@/store/api/mealsApi";
import { CookingStyle, FoodRequestStatus } from "@/types/enum";
import type {
  FoodItemDTO,
  FoodRequestDTO,
} from "@/types/food";

export function AdminFoodsPanel() {
  const [search, setSearch] = useState("");
  const [needsImage, setNeedsImage] = useState(false);
  const [includeArchived, setIncludeArchived] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingFood, setEditingFood] = useState<FoodItemDTO | null>(null);

  const { data: categoriesData } = useGetCategoriesQuery();
  const categoryOptions = categoriesData?.categories ?? [];
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Home-Cooked Meals");
  const [kcal, setKcal] = useState("150");
  const [protein, setProtein] = useState("8");
  const [carbs, setCarbs] = useState("15");
  const [fat, setFat] = useState("5");
  const [cookingStyle, setCookingStyle] = useState<CookingStyle>(
    CookingStyle.STANDARD
  );
  const [imageFile, setImageFile] = useState<File | null>(null);

  const debouncedSearch = useDebouncedValue(search, 300).trim();
  const effectiveSearch = debouncedSearch.length >= 2 ? debouncedSearch : undefined;
  const foodFilterKey = `${effectiveSearch ?? ""}|${needsImage}|${includeArchived}`;
  const {
    data,
    isLoading,
    isError: isFoodsError,
    refetch: refetchFoods,
  } = useGetAdminFoodsQuery({
    search: effectiveSearch,
    needsImage,
    includeArchived,
    limit: 50,
  });
  const [fetchMoreFoods, { isFetching: isLoadingMoreFoods }] =
    useLazyGetAdminFoodsQuery();
  const {
    items: foods,
    nextCursor: foodsNextCursor,
    appendPage: appendFoodsPage,
  } = useCursorPagination(data?.foods ?? [], data?.nextCursor, foodFilterKey);

  const [createFood, { isLoading: isCreating }] = useCreateAdminFoodMutation();
  const [updateFood, { isLoading: isUpdating }] = useUpdateAdminFoodMutation();
  const [archiveFood] = useArchiveAdminFoodMutation();

  async function handleLoadMoreFoods() {
    if (!foodsNextCursor) return;
    try {
      const res = await fetchMoreFoods({
        search: effectiveSearch,
        needsImage,
        includeArchived,
        cursor: foodsNextCursor,
        limit: 50,
      }).unwrap();
      appendFoodsPage(res.foods, res.nextCursor);
    } catch {
      toast.error("Could not load more foods.");
    }
  }

  function openCreate() {
    setEditingFood(null);
    setName("");
    setCategory("Home-Cooked Meals");
    setKcal("150");
    setProtein("8");
    setCarbs("15");
    setFat("5");
    setCookingStyle(CookingStyle.STANDARD);
    setImageFile(null);
    setDialogOpen(true);
  }

  function openEdit(food: FoodItemDTO) {
    setEditingFood(food);
    setName(food.name);
    setCategory(food.category);
    setKcal(String(food.kcalPer100g));
    setProtein(String(food.proteinPer100g));
    setCarbs(String(food.carbsPer100g));
    setFat(String(food.fatPer100g));
    setCookingStyle(food.defaultCookingStyle);
    setImageFile(null);
    setDialogOpen(true);
  }

  async function handleSaveFood(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editingFood && !imageFile) {
      toast.error("Please select an image (JPEG, PNG, or WebP) for the new food.");
      return;
    }

    const fd = new FormData();
    fd.append("name", name.trim());
    fd.append("category", category.trim());
    fd.append("kcalPer100g", kcal);
    fd.append("proteinPer100g", protein);
    fd.append("carbsPer100g", carbs);
    fd.append("fatPer100g", fat);
    fd.append("defaultCookingStyle", cookingStyle);
    if (imageFile) {
      fd.append("image", imageFile);
    }

    try {
      if (editingFood) {
        await updateFood({ id: editingFood.id, formData: fd }).unwrap();
        toast.success(`Updated ${name}.`);
      } else {
        await createFood(fd).unwrap();
        toast.success(`Added ${name} to global catalog.`);
      }
      setDialogOpen(false);
    } catch (err: unknown) {
      const msg =
        (err as { data?: { error?: string } })?.data?.error ||
        "Failed to save food item.";
      toast.error(msg);
    }
  }

  async function handleArchive(food: FoodItemDTO) {
    try {
      await archiveFood(food.id).unwrap();
      toast.success(`Archived ${food.name}.`);
    } catch (err: unknown) {
      const msg =
        (err as { data?: { error?: string } })?.data?.error ||
        "Could not archive food.";
      toast.error(msg);
    }
  }

  return (
    <Card className="kcalio-card-enter kcalio-hover-lift min-w-0 rounded-3xl border border-border/70 bg-card text-card-foreground shadow-[0_18px_45px_-24px_rgb(6_78_59/0.28)] dark:shadow-[0_18px_45px_-20px_rgb(163_230_53/0.16)]">
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <UtensilsCrossed className="size-5 shrink-0 rounded-lg bg-lime-400/25 p-1 text-emerald-700 dark:text-lime-300" aria-hidden="true" />
            Global Food Catalog ({foods.length})
          </CardTitle>
          <CardDescription>
            Create, edit, upload WebP images, or archive global catalog foods.
          </CardDescription>
        </div>

        <Button type="button" size="sm" onClick={openCreate} className="min-h-11 gap-1.5 rounded-full bg-lime-400 px-5 font-semibold text-emerald-950 shadow-[0_10px_24px_-10px_rgb(163_230_53/0.9)] hover:bg-lime-300 focus-visible:ring-lime-400/60">
          <Plus className="size-4" aria-hidden="true" />
          Add Food
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full min-w-0 flex-1 sm:w-auto sm:min-w-55">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search catalog foods..."
              aria-label="Search catalog foods"
              className="min-h-11 rounded-full border-border bg-background/60 pl-10 focus-visible:ring-lime-400/50"
            />
          </div>
          <Button
            type="button"
            size="sm"
            variant={needsImage ? "default" : "outline"}
            onClick={() => setNeedsImage((v) => !v)}
            aria-pressed={needsImage}
            className={cn(
              "min-h-10 rounded-full px-4 font-semibold",
              needsImage && "bg-lime-400 text-emerald-950 hover:bg-lime-300"
            )}
          >
            Needs image
          </Button>
          <Button
            type="button"
            size="sm"
            variant={includeArchived ? "default" : "outline"}
            onClick={() => setIncludeArchived((v) => !v)}
            aria-pressed={includeArchived}
            className={cn(
              "min-h-10 rounded-full px-4 font-semibold",
              includeArchived && "bg-lime-400 text-emerald-950 hover:bg-lime-300"
            )}
          >
            Include archived
          </Button>
        </div>

        {isLoading ? (
          <SkeletonRegion label="Loading catalog" className="space-y-2.5">
            {Array.from({ length: 6 }, (_, idx) => (
              <SkeletonListRow key={idx} />
            ))}
          </SkeletonRegion>
        ) : isFoodsError ? (
          <QueryErrorState
            title="Unable to load food catalog"
            onRetry={() => void refetchFoods()}
            compact
          />
        ) : (
          <>
          <div className="space-y-3 md:hidden">
            {foods.map((food, index) => (
              <div
                key={food.id}
                className="kcalio-card-enter kcalio-hover-lift space-y-2.5 rounded-3xl border border-border/70 bg-accent/40 p-4"
                style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <FoodImage
                    src={food.thumbUrl ?? food.imageUrl}
                    alt={food.name}
                    className="size-10"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-foreground">
                      {food.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {food.category} · {food.kcalPer100g} kcal/100g
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge
                    variant="outline"
                    className={cn(
                      "rounded-full",
                      food.isActive
                        ? "border-lime-500/40 bg-lime-400/20 font-semibold text-emerald-800 dark:text-lime-300"
                        : "border-zinc-500/30 bg-zinc-500/15 text-muted-foreground"
                    )}
                  >
                    {food.isActive ? "Active" : "Archived"}
                  </Badge>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => openEdit(food)}
                      className="min-h-11 rounded-full px-4"
                    >
                      <Pencil className="mr-1 size-3.5" aria-hidden="true" />
                      Edit
                    </Button>
                    {food.isActive && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => handleArchive(food)}
                        className="min-h-11 rounded-full px-4"
                      >
                        <Archive className="mr-1 size-3.5" aria-hidden="true" />
                        Archive
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="hidden min-w-0 overflow-x-auto rounded-2xl border border-border/60 md:block">
            <Table className="min-w-[780px]">
              <TableHeader>
                <TableRow className="bg-accent/60 hover:bg-accent/60">
                  <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Food</TableHead>
                  <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Category</TableHead>
                  <TableHead className="text-right text-xs font-semibold tracking-wide text-muted-foreground uppercase">kcal / 100g</TableHead>
                  <TableHead className="text-right text-xs font-semibold tracking-wide text-muted-foreground uppercase">Macros (P/C/F)</TableHead>
                  <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Status</TableHead>
                  <TableHead className="text-right text-xs font-semibold tracking-wide text-muted-foreground uppercase">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {foods.map((food) => (
                  <TableRow key={food.id} className="hover:bg-accent/40">
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <FoodImage
                          src={food.thumbUrl ?? food.imageUrl}
                          alt={food.name}
                          className="size-10"
                        />
                        <div>
                          <p className="font-medium text-foreground">
                            {food.name}
                          </p>
                          {!food.imageUrl && (
                            <span className="text-[11px] text-amber-600 dark:text-amber-400">
                              Needs image
                            </span>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {food.category}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs">
                      {food.kcalPer100g}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs text-muted-foreground">
                      {food.proteinPer100g} / {food.carbsPer100g} /{" "}
                      {food.fatPer100g}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={food.isActive ? "secondary" : "outline"}
                        className={cn(
                          "rounded-full",
                          food.isActive &&
                            "bg-lime-400/25 font-semibold text-emerald-800 dark:text-lime-300"
                        )}
                      >
                        {food.isActive ? "Active" : "Archived"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          type="button"
                          size="xs"
                          variant="outline"
                          onClick={() => openEdit(food)}
                          className="min-h-10 rounded-full px-3.5"
                        >
                          <Pencil className="mr-1 size-3" aria-hidden="true" />
                          Edit
                        </Button>
                        {food.isActive && (
                          <Button
                            type="button"
                            size="xs"
                            variant="outline"
                            onClick={() => handleArchive(food)}
                            className="min-h-10 rounded-full px-3.5"
                          >
                            <Archive className="mr-1 size-3" aria-hidden="true" />
                            Archive
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
            {foodsNextCursor && (
              <div className="mt-4 flex justify-center">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isLoadingMoreFoods}
                  onClick={handleLoadMoreFoods}
                  className="min-h-11 rounded-full px-5"
                >
                  {isLoadingMoreFoods && (
                    <Loader2
                      className="mr-2 size-3.5 animate-spin"
                      aria-hidden="true"
                    />
                  )}
                  Load more foods
                </Button>
              </div>
            )}
          </>
        )}
      </CardContent>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="mx-auto w-[calc(100vw-2rem)] max-w-[calc(100vw-2rem)] rounded-3xl border border-border bg-card text-card-foreground sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingFood ? `Edit ${editingFood.name}` : "Add Global Food"}
            </DialogTitle>
            <DialogDescription>
              Images are validated, stripped of EXIF metadata, and stored as
              1200px &amp; 320px WebP.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveFood} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="admin-food-name">Name</Label>
              <Input
                id="admin-food-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="admin-food-category">Category</Label>
                {categoryOptions.length > 0 ? (
                  <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger id="admin-food-category" className="min-h-11 w-full rounded-2xl">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categoryOptions.map((cat) => (
                        <SelectItem key={cat.id} value={cat.name}>
                          {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Input
                    id="admin-food-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    required
                  />
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="admin-food-style">Default Style</Label>
                <Select
                  value={cookingStyle}
                  onValueChange={(v) => setCookingStyle(v as CookingStyle)}
                >
                  <SelectTrigger id="admin-food-style" className="min-h-11 w-full rounded-2xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={CookingStyle.LIGHT_JHOL}>Light Jhol</SelectItem>
                    <SelectItem value={CookingStyle.STANDARD}>Standard</SelectItem>
                    <SelectItem value={CookingStyle.RICH_BHUNA}>Rich Bhuna</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="space-y-1">
                <Label htmlFor="admin-food-kcal">kcal/100g</Label>
                <Input
                  id="admin-food-kcal"
                  type="number"
                  min={0}
                  max={1000}
                  value={kcal}
                  onChange={(e) => setKcal(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="admin-food-protein">Protein (g)</Label>
                <Input
                  id="admin-food-protein"
                  type="number"
                  step="0.1"
                  min={0}
                  max={100}
                  value={protein}
                  onChange={(e) => setProtein(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="admin-food-carbs">Carbs (g)</Label>
                <Input
                  id="admin-food-carbs"
                  type="number"
                  step="0.1"
                  min={0}
                  max={100}
                  value={carbs}
                  onChange={(e) => setCarbs(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="admin-food-fat">Fat (g)</Label>
                <Input
                  id="admin-food-fat"
                  type="number"
                  step="0.1"
                  min={0}
                  max={100}
                  value={fat}
                  onChange={(e) => setFat(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin-food-image">
                Food Image {editingFood ? "(optional to replace)" : "(required)"}
              </Label>
              <Input
                id="admin-food-image"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                className="min-h-11 rounded-full px-5"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isCreating || isUpdating} className="min-h-11 gap-1.5 rounded-full bg-lime-400 px-5 font-semibold text-emerald-950 shadow-[0_10px_24px_-10px_rgb(163_230_53/0.9)] hover:bg-lime-300 focus-visible:ring-lime-400/60">
                {(isCreating || isUpdating) && (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                )}
                {editingFood ? "Save Changes" : "Create Food"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

export function AdminFoodRequestsPanel() {
  const [statusFilter, setStatusFilter] = useState<FoodRequestStatus>(
    FoodRequestStatus.PENDING
  );
  const [approvingReq, setApprovingReq] = useState<FoodRequestDTO | null>(null);
  const [rejectingReq, setRejectingReq] = useState<FoodRequestDTO | null>(null);

  const [finalName, setFinalName] = useState("");
  const [finalCategory, setFinalCategory] = useState("Home-Cooked Meals");
  const [finalKcal, setFinalKcal] = useState("150");
  const [finalProtein, setFinalProtein] = useState("8");
  const [finalCarbs, setFinalCarbs] = useState("15");
  const [finalFat, setFinalFat] = useState("5");
  const [finalStyle, setFinalStyle] = useState<CookingStyle>(
    CookingStyle.STANDARD
  );
  const [finalImage, setFinalImage] = useState<File | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");

  const {
    data,
    isLoading,
    isError: isRequestsError,
    refetch: refetchRequests,
  } = useGetAdminFoodRequestsQuery({
    status: statusFilter,
    limit: 50,
  });
  const [fetchMoreRequests, { isFetching: isLoadingMoreRequests }] =
    useLazyGetAdminFoodRequestsQuery();
  const {
    items: requests,
    nextCursor: requestsNextCursor,
    appendPage: appendRequestsPage,
  } = useCursorPagination(
    data?.requests ?? [],
    data?.nextCursor,
    statusFilter
  );
  const [approveRequest, { isLoading: isApproving }] =
    useApproveFoodRequestMutation();
  const [rejectRequest, { isLoading: isRejecting }] =
    useRejectFoodRequestMutation();

  async function handleLoadMoreRequests() {
    if (!requestsNextCursor) return;
    try {
      const res = await fetchMoreRequests({
        status: statusFilter,
        cursor: requestsNextCursor,
        limit: 50,
      }).unwrap();
      appendRequestsPage(res.requests, res.nextCursor);
    } catch {
      toast.error("Could not load more food requests.");
    }
  }

  function openApprove(req: FoodRequestDTO) {
    setApprovingReq(req);
    setFinalName(req.name);
    setFinalCategory(req.category || "Home-Cooked Meals");
    setFinalKcal(String(req.suggestedKcalPer100g ?? 150));
    setFinalProtein(String(req.suggestedProteinPer100g ?? 8));
    setFinalCarbs(String(req.suggestedCarbsPer100g ?? 15));
    setFinalFat(String(req.suggestedFatPer100g ?? 5));
    setFinalStyle(req.suggestedCookingStyle ?? CookingStyle.STANDARD);
    setFinalImage(null);
  }

  async function handleApproveSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!approvingReq) return;
    if (!approvingReq.imageUrl && !finalImage) {
      toast.error("An image is required to publish this food.");
      return;
    }

    const fd = new FormData();
    fd.append("name", finalName.trim());
    fd.append("category", finalCategory.trim());
    fd.append("kcalPer100g", finalKcal);
    fd.append("proteinPer100g", finalProtein);
    fd.append("carbsPer100g", finalCarbs);
    fd.append("fatPer100g", finalFat);
    fd.append("defaultCookingStyle", finalStyle);
    if (finalImage) {
      fd.append("image", finalImage);
    }

    try {
      await approveRequest({ id: approvingReq.id, formData: fd }).unwrap();
      toast.success(`Approved and published "${finalName}".`);
      setApprovingReq(null);
    } catch (err: unknown) {
      const msg =
        (err as { data?: { error?: string } })?.data?.error ||
        "Could not approve food request.";
      toast.error(msg);
    }
  }

  async function handleRejectSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!rejectingReq) return;
    try {
      await rejectRequest({
        id: rejectingReq.id,
        rejectionReason: rejectionReason.trim(),
      }).unwrap();
      toast.success(`Rejected "${rejectingReq.name}".`);
      setRejectingReq(null);
      setRejectionReason("");
    } catch (err: unknown) {
      const msg =
        (err as { data?: { error?: string } })?.data?.error ||
        "Could not reject food request.";
      toast.error(msg);
    }
  }

  return (
    <Card className="kcalio-card-enter kcalio-hover-lift min-w-0 rounded-3xl border border-border/70 bg-card text-card-foreground shadow-[0_18px_45px_-24px_rgb(6_78_59/0.28)] dark:shadow-[0_18px_45px_-20px_rgb(163_230_53/0.16)]" style={{ animationDelay: "80ms" }}>
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <CardTitle className="text-base">
            Food Addition Requests ({requests.length})
          </CardTitle>
          <CardDescription>
            Review user-submitted foods. Approving publishes directly to the
            global catalog.
          </CardDescription>
        </div>

        <div className="flex max-w-full flex-wrap items-center gap-1.5">
          {(
            [
              FoodRequestStatus.PENDING,
              FoodRequestStatus.APPROVED,
              FoodRequestStatus.REJECTED,
            ] as const
          ).map((status) => (
            <Button
              key={status}
              type="button"
              size="sm"
              variant={statusFilter === status ? "default" : "outline"}
              onClick={() => setStatusFilter(status)}
              aria-pressed={statusFilter === status}
              className={cn(
                "min-h-10 rounded-full px-4 font-semibold",
                statusFilter === status &&
                  "bg-lime-400 text-emerald-950 hover:bg-lime-300"
              )}
            >
              {status}
            </Button>
          ))}
        </div>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <SkeletonRegion label="Loading food requests" className="space-y-2.5">
            {Array.from({ length: 5 }, (_, idx) => (
              <SkeletonListRow key={idx} />
            ))}
          </SkeletonRegion>
        ) : isRequestsError ? (
          <QueryErrorState
            title="Unable to load food requests"
            onRetry={() => void refetchRequests()}
            compact
          />
        ) : requests.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-border bg-accent/40 p-8 text-center text-sm text-muted-foreground">
            No {statusFilter.toLowerCase()} food requests.
          </div>
        ) : (
          <div className="space-y-3">
            {requests.map((req, index) => (
              <div
                key={req.id}
                className="kcalio-card-enter kcalio-hover-lift flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-border/70 bg-accent/40 p-4"
                style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <FoodImage
                    src={req.thumbUrl ?? req.imageUrl}
                    alt={req.name}
                    className="size-11"
                  />
                  <div className="min-w-0">
                    <p className="font-semibold break-words text-foreground">{req.name}</p>
                    <p className="text-xs break-all text-muted-foreground">
                      By {req.requesterName ?? "User"} (
                      {req.requesterEmail ?? req.requesterId})
                      {req.suggestedKcalPer100g != null
                        ? ` · Suggested ${req.suggestedKcalPer100g} kcal/100g`
                        : ""}
                    </p>
                    {req.note && (
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Note: {req.note}
                      </p>
                    )}
                    {req.rejectionReason && (
                      <p className="mt-0.5 text-xs text-rose-600 dark:text-rose-400">
                        Rejected: {req.rejectionReason}
                      </p>
                    )}
                  </div>
                </div>

                {req.status === FoodRequestStatus.PENDING ? (
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="min-h-10 gap-1 rounded-full border-transparent bg-lime-400 px-4 font-semibold text-emerald-950 shadow-[0_10px_24px_-10px_rgb(163_230_53/0.9)] hover:bg-lime-300 hover:text-emerald-950"
                      onClick={() => openApprove(req)}
                    >
                      <CheckCircle2 className="size-3.5" aria-hidden="true" />
                      Approve
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="min-h-10 gap-1 rounded-full border-rose-500/40 px-4 text-rose-700 hover:bg-rose-500/10 dark:text-rose-300"
                      onClick={() => {
                        setRejectingReq(req);
                        setRejectionReason("");
                      }}
                    >
                      <XCircle className="size-3.5" aria-hidden="true" />
                      Reject
                    </Button>
                  </div>
                ) : (
                  <Badge
                    variant="outline"
                    className={cn(
                      "rounded-full",
                      req.status === FoodRequestStatus.APPROVED
                        ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : "border-rose-500/30 bg-rose-500/15 text-rose-700 dark:text-rose-300"
                    )}
                  >
                    {req.status}
                  </Badge>
                )}
              </div>
            ))}
            {requestsNextCursor && (
              <div className="pt-2 flex justify-center">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isLoadingMoreRequests}
                  onClick={handleLoadMoreRequests}
                  className="min-h-11 rounded-full px-5"
                >
                  {isLoadingMoreRequests && (
                    <Loader2
                      className="mr-2 size-3.5 animate-spin"
                      aria-hidden="true"
                    />
                  )}
                  Load more requests
                </Button>
              </div>
            )}
          </div>
        )}
      </CardContent>

      {/* Approve Request Modal */}
      <Dialog
        open={Boolean(approvingReq)}
        onOpenChange={(next) => !next && setApprovingReq(null)}
      >
        <DialogContent className="mx-auto w-[calc(100vw-2rem)] max-w-[calc(100vw-2rem)] rounded-3xl border border-border bg-card text-card-foreground sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Approve &amp; Publish Food</DialogTitle>
            <DialogDescription>
              Verify the final nutrition values and image before publishing to
              the global catalog.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleApproveSubmit} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="approve-name">Final Name</Label>
              <Input
                id="approve-name"
                value={finalName}
                onChange={(e) => setFinalName(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="approve-category">Category</Label>
                <Input
                  id="approve-category"
                  value={finalCategory}
                  onChange={(e) => setFinalCategory(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="approve-style">Default Style</Label>
                <Select
                  value={finalStyle}
                  onValueChange={(v) => setFinalStyle(v as CookingStyle)}
                >
                  <SelectTrigger id="approve-style" className="min-h-11 w-full rounded-2xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={CookingStyle.LIGHT_JHOL}>Light Jhol</SelectItem>
                    <SelectItem value={CookingStyle.STANDARD}>Standard</SelectItem>
                    <SelectItem value={CookingStyle.RICH_BHUNA}>Rich Bhuna</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="space-y-1">
                <Label htmlFor="approve-kcal">kcal/100g</Label>
                <Input
                  id="approve-kcal"
                  type="number"
                  min={0}
                  max={1000}
                  value={finalKcal}
                  onChange={(e) => setFinalKcal(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="approve-protein">Protein</Label>
                <Input
                  id="approve-protein"
                  type="number"
                  step="0.1"
                  min={0}
                  max={100}
                  value={finalProtein}
                  onChange={(e) => setFinalProtein(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="approve-carbs">Carbs</Label>
                <Input
                  id="approve-carbs"
                  type="number"
                  step="0.1"
                  min={0}
                  max={100}
                  value={finalCarbs}
                  onChange={(e) => setFinalCarbs(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="approve-fat">Fat</Label>
                <Input
                  id="approve-fat"
                  type="number"
                  step="0.1"
                  min={0}
                  max={100}
                  value={finalFat}
                  onChange={(e) => setFinalFat(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="approve-image">
                Food Image{" "}
                {approvingReq?.imageUrl
                  ? "(optional — request already has an image)"
                  : "(required)"}
              </Label>
              <Input
                id="approve-image"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setFinalImage(e.target.files?.[0] ?? null)}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setApprovingReq(null)}
                className="min-h-11 rounded-full px-5"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isApproving} className="min-h-11 gap-1.5 rounded-full bg-lime-400 px-5 font-semibold text-emerald-950 shadow-[0_10px_24px_-10px_rgb(163_230_53/0.9)] hover:bg-lime-300 focus-visible:ring-lime-400/60">
                {isApproving && (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                )}
                Approve &amp; Publish
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Reject Request Modal */}
      <Dialog
        open={Boolean(rejectingReq)}
        onOpenChange={(next) => !next && setRejectingReq(null)}
      >
        <DialogContent className="mx-auto w-[calc(100vw-2rem)] max-w-[calc(100vw-2rem)] rounded-3xl border border-border bg-card text-card-foreground sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reject Food Request</DialogTitle>
            <DialogDescription>
              Provide a clear reason for rejecting &ldquo;{rejectingReq?.name}
              &rdquo;.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRejectSubmit} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="reject-reason">Rejection Reason</Label>
              <Textarea
                id="reject-reason"
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="e.g. Duplicate of existing catalog item or missing nutrition info"
                rows={3}
                className="min-h-24 rounded-2xl"
                minLength={3}
                maxLength={300}
                required
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setRejectingReq(null)}
                className="min-h-11 rounded-full px-5"
              >
                Cancel
              </Button>
              <Button type="submit" variant="destructive" disabled={isRejecting} className="min-h-11 rounded-full px-5">
                {isRejecting && (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                )}
                Reject Request
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
