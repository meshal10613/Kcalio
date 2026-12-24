import { z } from "zod";

export const categoryIdParamsSchema = z.object({
  id: z.string().uuid("Invalid category ID format."),
});

export const categoryDtoSchema = z.object({
  id: z.string(),
  name: z.string(),
  normalizedName: z.string(),
  slug: z.string(),
  description: z.string().nullable(),
  imageUrl: z.string().nullable(),
  sortOrder: z.number().int(),
  isActive: z.boolean(),
  foodCount: z.number().int().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const categoriesListResponseSchema = z.object({
  categories: z.array(categoryDtoSchema),
});

export const categoryResponseSchema = z.object({
  category: categoryDtoSchema,
});

export const adminCategoriesQuerySchema = z.object({
  includeArchived: z.enum(["true", "false"]).optional(),
});

export const createCategoryBodySchema = z.object({
  name: z.string().trim().min(2, "Category name is required.").max(60),
  description: z.string().trim().max(240).nullable().optional(),
  imageUrl: z.string().trim().max(500).nullable().optional(),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
});

export const updateCategoryBodySchema = z.object({
  name: z.string().trim().min(2).max(60).optional(),
  description: z.string().trim().max(240).nullable().optional(),
  imageUrl: z.string().trim().max(500).nullable().optional(),
  sortOrder: z.coerce.number().int().min(0).max(999).optional(),
  isActive: z.boolean().optional(),
});
