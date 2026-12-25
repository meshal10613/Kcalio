"use client";

import { useState, type FormEvent } from "react";
import { Archive, FolderTree, Loader2, Pencil, Plus, RotateCcw } from "lucide-react";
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
import { SkeletonRegion, SkeletonTable } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import {
  useArchiveAdminCategoryMutation,
  useCreateAdminCategoryMutation,
  useGetAdminCategoriesQuery,
  useUpdateAdminCategoryMutation,
  type FoodCategoryDTO,
} from "@/store/api/categoriesApi";

export function AdminCategoriesView() {
  const [includeArchived, setIncludeArchived] = useState(false);
  const { data, isLoading, isError, refetch } = useGetAdminCategoriesQuery({
    includeArchived,
  });

  const [createCategory, { isLoading: isCreating }] =
    useCreateAdminCategoryMutation();
  const [updateCategory, { isLoading: isUpdating }] =
    useUpdateAdminCategoryMutation();
  const [archiveCategory] = useArchiveAdminCategoryMutation();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<FoodCategoryDTO | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [sortOrder, setSortOrder] = useState("0");

  const categories = data?.categories ?? [];

  function openCreate() {
    setEditing(null);
    setName("");
    setDescription("");
    setSortOrder(String(categories.length + 1));
    setDialogOpen(true);
  }

  function openEdit(cat: FoodCategoryDTO) {
    setEditing(cat);
    setName(cat.name);
    setDescription(cat.description ?? "");
    setSortOrder(String(cat.sortOrder));
    setDialogOpen(true);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Category name is required.");
      return;
    }
    try {
      if (editing) {
        await updateCategory({
          id: editing.id,
          name: name.trim(),
          description: description.trim() || null,
          sortOrder: Number(sortOrder) || 0,
        }).unwrap();
        toast.success(`Updated category "${name.trim()}".`);
      } else {
        await createCategory({
          name: name.trim(),
          description: description.trim() || null,
          sortOrder: Number(sortOrder) || 0,
        }).unwrap();
        toast.success(`Created category "${name.trim()}".`);
      }
      setDialogOpen(false);
    } catch (err: unknown) {
      const msg =
        (err as { data?: { error?: string } })?.data?.error ||
        "Could not save category.";
      toast.error(msg);
    }
  }

  async function handleToggleActive(cat: FoodCategoryDTO) {
    try {
      if (cat.isActive) {
        await archiveCategory(cat.id).unwrap();
        toast.success(`Archived "${cat.name}".`);
      } else {
        await updateCategory({ id: cat.id, isActive: true }).unwrap();
        toast.success(`Restored "${cat.name}".`);
      }
    } catch {
      toast.error("Could not update category status.");
    }
  }

  return (
    <div className="kcalio-page-enter w-full min-w-0 space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3 sm:items-center">
        <div>
          <p className="inline-flex w-fit items-center rounded-full bg-lime-400/25 px-3 py-1 text-[11px] font-bold tracking-wider text-emerald-800 uppercase dark:bg-lime-400/15 dark:text-lime-300">
            Administrator Controls
          </p>
          <h1 className="flex items-center gap-2 mt-2 flex-wrap text-2xl font-bold tracking-tight text-balance text-foreground sm:text-3xl">
            <FolderTree className="size-8 shrink-0 rounded-2xl bg-lime-400/25 p-1.5 text-emerald-700 dark:text-lime-300" aria-hidden="true" />
            Food Showcase Categories
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-pretty text-muted-foreground">
            Organize global foods into curated categories for the user showcase and food catalog.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant={includeArchived ? "secondary" : "outline"}
            onClick={() => setIncludeArchived((prev) => !prev)}
            aria-pressed={includeArchived}
            className={`min-h-11 rounded-full px-4 ${includeArchived ? "bg-lime-400 font-semibold text-emerald-950 hover:bg-lime-300" : "border-border bg-card hover:bg-accent"}`}
          >
            {includeArchived ? "Showing Archived" : "Show Archived"}
          </Button>
          <Button type="button" onClick={openCreate} className="min-h-11 gap-1.5 rounded-full bg-lime-400 px-5 font-semibold text-emerald-950 shadow-[0_10px_24px_-10px_rgb(163_230_53/0.9)] hover:bg-lime-300 focus-visible:ring-lime-400/60">
            <Plus className="size-4" aria-hidden="true" />
            Add Category
          </Button>
        </div>
      </div>

      <Card className="kcalio-card-enter kcalio-hover-lift min-w-0 rounded-3xl border border-border/70 bg-card text-card-foreground shadow-[0_18px_45px_-24px_rgb(6_78_59/0.28)] dark:shadow-[0_18px_45px_-20px_rgb(163_230_53/0.16)]" style={{ animationDelay: "70ms" }}>
        <CardHeader>
          <CardTitle className="text-base">
            Categories ({categories.length})
          </CardTitle>
          <CardDescription>
            Sort order controls how categories appear in the user showcase.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <SkeletonRegion label="Loading categories">
              <SkeletonTable rows={6} columns={6} />
            </SkeletonRegion>
          ) : isError ? (
            <QueryErrorState
              title="Unable to load categories"
              onRetry={() => void refetch()}
              compact
            />
          ) : categories.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-border bg-accent/40 p-8 text-center text-sm text-muted-foreground">
              No categories yet. Click &ldquo;Add Category&rdquo; to create one.
            </div>
          ) : (
            <div className="min-w-0 overflow-x-auto rounded-2xl border border-border/60">
              <Table className="min-w-[720px]">
                <TableHeader>
                  <TableRow className="bg-accent/60 hover:bg-accent/60">
                    <TableHead className="w-16 text-xs font-semibold tracking-wide text-muted-foreground uppercase">Order</TableHead>
                    <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Category</TableHead>
                    <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Description</TableHead>
                    <TableHead className="text-right text-xs font-semibold tracking-wide text-muted-foreground uppercase">Foods</TableHead>
                    <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Status</TableHead>
                    <TableHead className="text-right text-xs font-semibold tracking-wide text-muted-foreground uppercase">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {categories.map((cat) => (
                    <TableRow key={cat.id} className="hover:bg-accent/40">
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        #{cat.sortOrder}
                      </TableCell>
                      <TableCell className="font-medium text-foreground">
                        {cat.name}
                      </TableCell>
                      <TableCell className="max-w-xs truncate text-xs text-muted-foreground">
                        {cat.description || "—"}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs">
                        {cat.foodCount ?? 0}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={cat.isActive ? "secondary" : "outline"}
                          className={`rounded-full ${cat.isActive ? "bg-lime-400/25 font-semibold text-emerald-800 dark:text-lime-300" : ""}`}
                        >
                          {cat.isActive ? "Active" : "Archived"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => openEdit(cat)}
                            className="min-h-10 gap-1.5 rounded-full px-3.5"
                          >
                            <Pencil className="size-3.5" aria-hidden="true" />
                            Edit
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => void handleToggleActive(cat)}
                            className="min-h-10 gap-1.5 rounded-full px-3.5"
                          >
                            {cat.isActive ? (
                              <>
                                <Archive className="size-3.5" aria-hidden="true" />
                                Archive
                              </>
                            ) : (
                              <>
                                <RotateCcw className="size-3.5" aria-hidden="true" />
                                Restore
                              </>
                            )}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="mx-auto w-[calc(100vw-2rem)] max-w-[calc(100vw-2rem)] rounded-3xl border border-border bg-card text-card-foreground sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit Food Category" : "Create Food Category"}
            </DialogTitle>
            <DialogDescription>
              Categories group global food items and power the user category showcase.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="cat-name">Category Name</Label>
              <Input
                id="cat-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Grains & Rice"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cat-desc">Description</Label>
              <Textarea
                id="cat-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short summary for the showcase..."
                rows={3}
                className="min-h-24 rounded-2xl"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cat-order">Display Order</Label>
              <Input
                id="cat-order"
                type="number"
                min={0}
                max={999}
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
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
                  <Loader2 className="mr-1.5 size-4 animate-spin" aria-hidden="true" />
                )}
                {editing ? "Save Changes" : "Create Category"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
