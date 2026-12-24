import {
  CACHE_TTL,
  bumpCacheVersion,
  cacheKeys,
  type CacheService,
} from "../../lib/cache";
import { ConflictError, NotFoundError } from "../../lib/errors";
import type { PrismaClient } from "../../../generated/prisma/client";
import type { z } from "zod";
import type {
  createCategoryBodySchema,
  updateCategoryBodySchema,
} from "./categories.validation";

export type CreateCategoryBody = z.infer<typeof createCategoryBodySchema>;
export type UpdateCategoryBody = z.infer<typeof updateCategoryBodySchema>;

function toSlug(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function toCategoryDTO(row: {
  id: string;
  name: string;
  normalizedName: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  _count?: { foods: number };
}) {
  return {
    id: row.id,
    name: row.name,
    normalizedName: row.normalizedName,
    slug: row.slug,
    description: row.description,
    imageUrl: row.imageUrl,
    sortOrder: row.sortOrder,
    isActive: row.isActive,
    ...(row._count ? { foodCount: row._count.foods } : {}),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export class CategoriesService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly cache?: CacheService
  ) {}

  private async invalidateCategoryCaches(): Promise<void> {
    if (!this.cache) return;
    await Promise.all([
      this.cache.del(cacheKeys.categoriesPublic()),
      bumpCacheVersion(this.cache, cacheKeys.foodsCatalogVersion()),
    ]);
  }

  async listPublicCategories() {
    if (this.cache) {
      const cached = await this.cache.get<{ categories: ReturnType<typeof toCategoryDTO>[] }>(
        cacheKeys.categoriesPublic()
      );
      if (cached) {
        return cached;
      }
    }

    const rows = await this.prisma.foodCategory.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: {
        _count: {
          select: {
            foods: { where: { isActive: true } },
          },
        },
      },
    });
    const result = { categories: rows.map(toCategoryDTO) };
    if (this.cache) {
      await this.cache.set(
        cacheKeys.categoriesPublic(),
        result,
        CACHE_TTL.FOODS_LIST_SECONDS
      );
    }
    return result;
  }

  async listAdminCategories(includeArchived = false) {
    const rows = await this.prisma.foodCategory.findMany({
      where: includeArchived ? {} : { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: {
        _count: {
          select: { foods: true },
        },
      },
    });
    return { categories: rows.map(toCategoryDTO) };
  }

  async createCategory(body: CreateCategoryBody) {
    const name = body.name.trim();
    const normalizedName = name.toLowerCase();
    const slug = toSlug(name) || `category-${Date.now()}`;

    const duplicate = await this.prisma.foodCategory.findFirst({
      where: { OR: [{ normalizedName }, { slug }] },
      select: { id: true },
    });
    if (duplicate) {
      throw new ConflictError("A category with this name already exists.");
    }

    const created = await this.prisma.foodCategory.create({
      data: {
        name,
        normalizedName,
        slug,
        description: body.description?.trim() || null,
        imageUrl: body.imageUrl?.trim() || null,
        sortOrder: body.sortOrder ?? 0,
        isActive: true,
      },
      include: { _count: { select: { foods: true } } },
    });

    await this.invalidateCategoryCaches();
    return toCategoryDTO(created);
  }

  async updateCategory(id: string, body: UpdateCategoryBody) {
    const existing = await this.prisma.foodCategory.findUnique({
      where: { id },
      select: { id: true, name: true },
    });
    if (!existing) {
      throw new NotFoundError("Category not found.");
    }

    let nextName: string | undefined;
    let nextNormalized: string | undefined;
    let nextSlug: string | undefined;

    if (body.name !== undefined) {
      nextName = body.name.trim();
      nextNormalized = nextName.toLowerCase();
      nextSlug = toSlug(nextName) || existing.id;

      const conflict = await this.prisma.foodCategory.findFirst({
        where: {
          id: { not: id },
          OR: [{ normalizedName: nextNormalized }, { slug: nextSlug }],
        },
        select: { id: true },
      });
      if (conflict) {
        throw new ConflictError("Another category already uses that name.");
      }
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const cat = await tx.foodCategory.update({
        where: { id },
        data: {
          name: nextName,
          normalizedName: nextNormalized,
          slug: nextSlug,
          description:
            body.description !== undefined
              ? body.description?.trim() || null
              : undefined,
          imageUrl:
            body.imageUrl !== undefined
              ? body.imageUrl?.trim() || null
              : undefined,
          sortOrder: body.sortOrder,
          isActive: body.isActive,
        },
        include: { _count: { select: { foods: true } } },
      });

      if (nextName && nextName !== existing.name) {
        await tx.foodItem.updateMany({
          where: { categoryId: id },
          data: { category: nextName },
        });
      }

      return cat;
    });

    await this.invalidateCategoryCaches();
    return toCategoryDTO(updated);
  }

  async archiveCategory(id: string) {
    const existing = await this.prisma.foodCategory.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundError("Category not found.");
    }

    const updated = await this.prisma.foodCategory.update({
      where: { id },
      data: { isActive: false },
      include: { _count: { select: { foods: true } } },
    });

    await this.invalidateCategoryCaches();
    return toCategoryDTO(updated);
  }
}
