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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-wider text-primary uppercase">
            Administrator Controls
          </p>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-foreground">
            <FolderTree className="size-6 text-primary" aria-hidden="true" />
            Food Showcase Categories
          </h1>
          <p className="text-sm text-muted-foreground">
            Organize global foods into curated categories for the user showcase and food catalog.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant={includeArchived ? "secondary" : "outline"}
            onClick={() => setIncludeArchived((prev) => !prev)}
          >
            {includeArchived ? "Showing Archived" : "Show Archived"}
          </Button>
          <Button type="button" onClick={openCreate} className="gap-1.5">
            <Plus className="size-4" aria-hidden="true" />
            Add Category
          </Button>
        </div>
      </div>

      <Card className="border-border/70 bg-card shadow-xs">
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
            <div className="rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              No categories yet. Click &ldquo;Add Category&rdquo; to create one.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-16">Order</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-right">Foods</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {categories.map((cat) => (
                    <TableRow key={cat.id}>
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
                        <Badge variant={cat.isActive ? "secondary" : "outline"}>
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
                            className="gap-1.5"
                          >
                            <Pencil className="size-3.5" aria-hidden="true" />
                            Edit
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => void handleToggleActive(cat)}
                            className="gap-1.5"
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
        <DialogContent className="sm:max-w-md">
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
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isCreating || isUpdating}>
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
