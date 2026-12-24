"use client";

import { useState } from "react";
import { FolderTree, Utensils } from "lucide-react";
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
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-wider text-primary uppercase">
          Food Explorer
        </p>
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-foreground">
          <FolderTree className="size-6 text-primary" aria-hidden="true" />
          Food Categories Showcase
        </h1>
        <p className="text-sm text-muted-foreground">
          Browse curated food categories and inspect calories, protein, carbs, and fats per 100g.
        </p>
      </div>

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
        <Card className="border-border/70 bg-card shadow-xs">
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            No food categories available yet.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => {
            const isSelected = activeCategoryName === cat.name;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.name)}
                className={cn(
                  "flex flex-col justify-between rounded-md border p-4 text-left transition-all",
                  isSelected
                    ? "border-primary bg-primary/8 shadow-xs"
                    : "border-border/70 bg-card hover:border-primary/40 hover:bg-muted/30"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-base font-semibold text-foreground">
                    {cat.name}
                  </span>
                  <Badge variant={isSelected ? "default" : "secondary"}>
                    {cat.foodCount ?? 0} foods
                  </Badge>
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  {cat.description || "Explore nutritious dishes in this category."}
                </p>
              </button>
            );
          })}
        </div>
      )}

      {activeCategoryName && (
        <Card className="border-border/70 bg-card shadow-xs">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Utensils className="size-4 text-primary" aria-hidden="true" />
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
              <p className="rounded-md border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                No foods in this category yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {foods.map((food) => {
                  const styleMeta = COOKING_STYLE_META[food.defaultCookingStyle];
                  return (
                    <div
                      key={food.id}
                      className="flex items-center gap-3 rounded-md border border-border/70 bg-muted/20 p-3"
                    >
                      <FoodImage
                        src={food.thumbUrl ?? food.imageUrl}
                        alt={food.name}
                        className="size-12 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {food.name}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {food.kcalPer100g} kcal · P {food.proteinPer100g}g · C{" "}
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
  );
}
