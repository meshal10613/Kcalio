"use client";

import { useState } from "react";
import { Check, FolderTree, Utensils } from "lucide-react";
import { FoodImage } from "@/components/dashboard/FoodImage";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { SkeletonCardGrid, SkeletonRegion } from "@/components/ui/skeleton";
import { COOKING_STYLE_META, cn } from "@/lib/utils";
import { useGetCategoriesQuery } from "@/store/api/categoriesApi";
import { useGetFoodsQuery } from "@/store/api/mealsApi";

export function CategoriesShowcaseView() {
  const {
    data: catData,
    isLoading: isCatsLoading,
    isError: isCatsError,
    refetch: refetchCats,
  } = useGetCategoriesQuery();

  const categories = catData?.categories ?? [];
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const activeCategoryName = selectedCategory ?? categories[0]?.name ?? undefined;

  const {
    data: foodsData,
    isLoading: isFoodsLoading,
    isError: isFoodsError,
    refetch: refetchFoods,
  } = useGetFoodsQuery(
    { category: activeCategoryName, limit: 50 },
    { skip: !activeCategoryName }
  );

  const foods = foodsData?.foods ?? [];

  return (
    <div className="kcalio-page-enter mx-auto w-full max-w-[1600px] min-w-0 space-y-4 sm:space-y-6">
      <div>
        <p className="text-xs font-bold tracking-widest text-emerald-600 uppercase dark:text-lime-300">
          Food Explorer
        </p>
        <h1 className="mt-1 flex flex-wrap items-center gap-2.5 text-3xl font-extrabold tracking-tight text-balance text-foreground sm:text-4xl">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-lime-400/25 text-emerald-700 dark:bg-lime-400/15 dark:text-lime-300"><FolderTree className="size-6" aria-hidden="true" /></span>
          Food Categories Showcase
        </h1>
        <p className="mt-1 text-sm text-muted-foreground sm:text-base">
          Browse curated food categories and inspect calories, protein, carbs, and fats per 100g.
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 sm:gap-6 xl:grid-cols-12">
      <div className="min-w-0 space-y-4 xl:col-span-7">
      {categories.length > 0 && (
        <div
          className="kcalio-no-scrollbar -mx-1 flex max-w-full gap-1.5 overflow-x-auto px-1 pb-1"
          role="group"
          aria-label="Quick select food category"
        >
          {categories.map((cat) => {
            const isActive = activeCategoryName === cat.name;
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setSelectedCategory(cat.name)}
                className={cn(
                  "min-h-10 shrink-0 rounded-full border px-4 py-2 text-xs font-semibold whitespace-nowrap transition-all focus-visible:ring-2 focus-visible:ring-lime-400 focus-visible:outline-none sm:text-sm",
                  isActive
                    ? "kcalio-lime-glow border-lime-400 bg-lime-400 text-emerald-950 shadow-sm"
                    : "border-border bg-card text-muted-foreground hover:border-lime-400/60 hover:text-foreground"
                )}
              >
                {cat.name}
              </button>
            );
          })}
        </div>
      )}

      {isCatsLoading ? (
        <SkeletonRegion label="Loading food categories">
          <SkeletonCardGrid count={6} />
        </SkeletonRegion>
      ) : isCatsError ? (
        <QueryErrorState
          title="Unable to load categories"
          onRetry={() => void refetchCats()}
        />
      ) : categories.length === 0 ? (
        <Card className="kcalio-card-enter rounded-3xl border border-dashed border-border bg-accent/40 shadow-none">
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            No food categories available yet.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:gap-4 2xl:grid-cols-3">
          {categories.map((cat, catIndex) => {
            const isSelected = activeCategoryName === cat.name;
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelectedCategory(cat.name)}
                style={{ animationDelay: `${Math.min(catIndex, 8) * 50}ms`, animationFillMode: "backwards" }}
                className={cn(
                  "kcalio-card-enter kcalio-hover-lift group relative flex min-w-0 flex-col overflow-hidden rounded-3xl border bg-card text-left shadow-sm transition-all focus-visible:ring-2 focus-visible:ring-lime-400 focus-visible:outline-none",
                  isSelected
                    ? "border-lime-400 ring-2 ring-lime-400/70 dark:bg-lime-400/5"
                    : "border-border hover:border-lime-400/60"
                )}
              >
                <FoodImage
                  src={cat.imageUrl}
                  alt={cat.name}
                  className="aspect-[16/10] w-full shrink-0 rounded-none border-0"
                  iconClassName="size-10"
                />
                {isSelected && (
                  <span className="kcalio-lime-glow absolute top-3 right-3 flex size-8 items-center justify-center rounded-full bg-lime-400 text-emerald-950 shadow-md" aria-hidden="true">
                    <Check className="size-4.5 stroke-[3]" />
                  </span>
                )}
                <span className="flex w-full min-w-0 flex-1 flex-col p-4">
                  <span className="flex items-start justify-between gap-2">
                    <span className="min-w-0 text-base font-bold break-words text-foreground">
                      {cat.name}
                    </span>
                    <Badge
                      variant={isSelected ? "default" : "secondary"}
                      className={cn("shrink-0", isSelected && "bg-lime-400 font-bold text-emerald-950 hover:bg-lime-400")}
                    >
                      {cat.foodCount ?? 0} foods
                    </Badge>
                  </span>
                  <span className="mt-1 line-clamp-2 text-xs break-words text-muted-foreground">
                    {cat.description || "Explore nutritious dishes in this category."}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}
      </div>

      {activeCategoryName && (
        <Card className="kcalio-card-enter min-w-0 rounded-3xl border border-border bg-card shadow-sm xl:sticky xl:top-6 xl:col-span-5" style={{ animationDelay: "100ms" }}>
          <CardHeader>
            <CardTitle className="flex flex-wrap items-center gap-2 text-lg font-bold break-words text-foreground sm:text-xl">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-lime-400/25 text-emerald-700 dark:bg-lime-400/15 dark:text-lime-300"><Utensils className="size-4.5" aria-hidden="true" /></span>
              {activeCategoryName} ({foods.length})
            </CardTitle>
            <CardDescription>
              Nutrition values shown per 100g serving
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isFoodsLoading ? (
              <SkeletonRegion label="Loading category foods">
                <SkeletonCardGrid count={6} />
              </SkeletonRegion>
            ) : isFoodsError ? (
              <QueryErrorState
                title="Unable to load foods for this category"
                onRetry={() => void refetchFoods()}
                compact
              />
            ) : foods.length === 0 ? (
              <p className="rounded-3xl border border-dashed border-border bg-accent/40 p-6 text-center text-sm text-muted-foreground">
                No foods in this category yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2.5">
                {foods.map((food, foodIndex) => {
                  const styleMeta = COOKING_STYLE_META[food.defaultCookingStyle];
                  return (
                    <div
                      key={food.id}
                      style={{ animationDelay: `${Math.min(foodIndex, 8) * 40}ms`, animationFillMode: "backwards" }}
                      className="kcalio-card-enter kcalio-hover-lift flex min-w-0 items-center gap-3 rounded-2xl border border-border bg-accent/40 p-3 hover:border-lime-400/50 dark:bg-card"
                    >
                      <FoodImage
                        src={food.thumbUrl ?? food.imageUrl}
                        alt={food.name}
                        className="size-14 shrink-0 rounded-2xl sm:size-16"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 text-sm font-bold break-words text-foreground">
                          {food.name}
                        </p>
                        <p className="mt-0.5 text-xs break-words text-muted-foreground">
                          <span className="font-mono font-bold text-emerald-600 dark:text-lime-300">{food.kcalPer100g} kcal</span>
                          {" "}· P {food.proteinPer100g}g · C{" "}
                          {food.carbsPer100g}g · F {food.fatPer100g}g
                        </p>
                        <Badge
                          variant="outline"
                          className={cn("mt-1.5 text-[10px]", styleMeta.badgeClass)}
                        >
                          {styleMeta.label}
                        </Badge>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}
      </div>
    </div>
  );
}
