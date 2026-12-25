import {
  CACHE_TTL,
  bumpCacheVersion,
  cacheKeys,
  getCacheVersion,
  type CacheService,
} from "../../lib/cache";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../../lib/errors";
import type { SettingsService } from "../settings/settings.service";
import { processFoodImage } from "../../lib/images";
import {
  FoodRequestStatus,
  inferFoodCategory,
  Role,
  UserStatus,
  type CookingStyle,
} from "../../lib/nutrition";
import type { SavedImagePair, StorageService } from "../../lib/storage";
import type { PrismaClient } from "../../../generated/prisma/client";
import type { NotificationsService } from "../notifications/notifications.service";
import { FOOD_LIMITS, FOOD_MESSAGES } from "./foods.constant";
import type {
  AdminFoodRequestsQuery,
  AdminFoodsQuery,
  ApproveFoodRequestBody,
  CreateFoodItemBody,
  CreateFoodRequestBody,
  FoodItemDTO,
  FoodRequestDTO,
  FoodsQuery,
  UpdateFoodItemBody,
} from "./foods.interface";

export function normalizeFoodName(name: string): string {
  return name.trim().toLowerCase();
}

function toFoodItemDTO(food: {
  id: string;
  createdById: string | null;
  categoryId?: string | null;
  name: string;
  normalizedName: string;
  category: string;
  kcalPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  defaultCookingStyle: string;
  imageUrl: string | null;
  thumbUrl: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}): FoodItemDTO {
  return {
    id: food.id,
    createdById: food.createdById,
    categoryId: food.categoryId ?? null,
    name: food.name,
    normalizedName: food.normalizedName,
    category: food.category,
    kcalPer100g: food.kcalPer100g,
    proteinPer100g: food.proteinPer100g,
    carbsPer100g: food.carbsPer100g,
    fatPer100g: food.fatPer100g,
    defaultCookingStyle: food.defaultCookingStyle as CookingStyle,
    imageUrl: food.imageUrl,
    thumbUrl: food.thumbUrl,
    isActive: food.isActive,
    createdAt: food.createdAt.toISOString(),
    updatedAt: food.updatedAt.toISOString(),
  };
}

function toFoodRequestDTO(req: {
  id: string;
  requesterId: string;
  requester?: { name: string; email: string } | null;
  name: string;
  normalizedName: string;
  category: string | null;
  note: string | null;
  suggestedKcalPer100g: number | null;
  suggestedProteinPer100g: number | null;
  suggestedCarbsPer100g: number | null;
  suggestedFatPer100g: number | null;
  suggestedCookingStyle: string | null;
  imageUrl: string | null;
  thumbUrl: string | null;
  status: string;
  reviewedById: string | null;
  reviewedAt: Date | null;
  rejectionReason: string | null;
  foodItemId: string | null;
  createdAt: Date;
  updatedAt: Date;
}): FoodRequestDTO {
  return {
    id: req.id,
    requesterId: req.requesterId,
    ...(req.requester
      ? {
          requesterName: req.requester.name,
          requesterEmail: req.requester.email,
        }
      : {}),
    name: req.name,
    normalizedName: req.normalizedName,
    category: req.category,
    note: req.note,
    suggestedKcalPer100g: req.suggestedKcalPer100g,
    suggestedProteinPer100g: req.suggestedProteinPer100g,
    suggestedCarbsPer100g: req.suggestedCarbsPer100g,
    suggestedFatPer100g: req.suggestedFatPer100g,
    suggestedCookingStyle:
      (req.suggestedCookingStyle as CookingStyle | null) ?? null,
    imageUrl: req.imageUrl,
    thumbUrl: req.thumbUrl,
    status: req.status as FoodRequestDTO["status"],
    reviewedById: req.reviewedById,
    reviewedAt: req.reviewedAt?.toISOString() ?? null,
    rejectionReason: req.rejectionReason,
    foodItemId: req.foodItemId,
    createdAt: req.createdAt.toISOString(),
    updatedAt: req.updatedAt.toISOString(),
  };
}

export class FoodsService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly cache: CacheService,
    private readonly storage: StorageService,
    private readonly notifications?: NotificationsService,
    private readonly settings?: SettingsService
  ) {}

  async listPublicFoods(
    query: FoodsQuery
  ): Promise<{ foods: FoodItemDTO[]; nextCursor: string | null }> {
    const limit = query.limit ?? FOOD_LIMITS.PAGE_DEFAULT_LIMIT;
    const version = await getCacheVersion(
      this.cache,
      cacheKeys.foodsCatalogVersion()
    );
    const cacheKey = cacheKeys.foodsCatalog(
      JSON.stringify({
        search: query.search ?? "",
        category: query.category ?? "",
        cursor: query.cursor ?? "",
        limit,
      }),
      version
    );

    const cached = await this.cache.get<{
      foods: FoodItemDTO[];
      nextCursor: string | null;
    }>(cacheKey);
    if (cached) {
      return cached;
    }

    const search = query.search?.trim();
    const rows = await this.prisma.foodItem.findMany({
      where: {
        isActive: true,
        ...(query.category ? { category: query.category } : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" } },
                { category: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: [{ name: "asc" }, { id: "asc" }],
      take: limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
    });

    const hasMore = rows.length > limit;
    const pageRows = hasMore ? rows.slice(0, limit) : rows;
    const nextCursor = hasMore ? pageRows[pageRows.length - 1]?.id ?? null : null;

    const result = {
      foods: pageRows.map(toFoodItemDTO),
      nextCursor,
    };

    await this.cache.set(cacheKey, result, CACHE_TTL.FOODS_LIST_SECONDS);
    return result;
  }

  async listAdminFoods(
    query: AdminFoodsQuery
  ): Promise<{ foods: FoodItemDTO[]; nextCursor: string | null }> {
    const limit = query.limit ?? FOOD_LIMITS.PAGE_DEFAULT_LIMIT;
    const search = query.search?.trim();
    const includeArchived = query.includeArchived === "true";
    const needsImage = query.needsImage === "true";

    const rows = await this.prisma.foodItem.findMany({
      where: {
        ...(!includeArchived ? { isActive: true } : {}),
        ...(needsImage ? { imageUrl: null } : {}),
        ...(query.category ? { category: query.category } : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" } },
                { category: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      take: limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
    });

    const hasMore = rows.length > limit;
    const pageRows = hasMore ? rows.slice(0, limit) : rows;
    const nextCursor = hasMore ? pageRows[pageRows.length - 1]?.id ?? null : null;

    return {
      foods: pageRows.map(toFoodItemDTO),
      nextCursor,
    };
  }

  async createAdminFood(
    adminId: string,
    data: CreateFoodItemBody,
    imageBuffer: Buffer | null
  ): Promise<FoodItemDTO> {
    if (!imageBuffer) {
      throw new BadRequestError(FOOD_MESSAGES.IMAGE_REQUIRED);
    }

    const normalizedName = normalizeFoodName(data.name);
    const existing = await this.prisma.foodItem.findUnique({
      where: { normalizedName },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictError(FOOD_MESSAGES.DUPLICATE_FOOD);
    }

    const processed = await processFoodImage(imageBuffer);
    const saved = await this.storage.savePair(
      processed.fullBuffer,
      processed.thumbBuffer,
      "foods"
    );

    try {
      const rawCategory = data.category?.trim() || inferFoodCategory(data.name);
      let resolvedCategory = rawCategory;
      let resolvedCategoryId: string | null = data.categoryId ?? null;
      if (typeof this.prisma.foodCategory?.findFirst === "function") {
        const matchedCat = resolvedCategoryId
          ? await this.prisma.foodCategory.findUnique({
              where: { id: resolvedCategoryId },
              select: { id: true, name: true },
            })
          : await this.prisma.foodCategory.findUnique({
              where: { normalizedName: rawCategory.toLowerCase() },
              select: { id: true, name: true },
            });
        if (matchedCat) {
          resolvedCategory = matchedCat.name;
          resolvedCategoryId = matchedCat.id;
        }
      }
      const food = await this.prisma.foodItem.create({
        data: {
          createdById: adminId,
          categoryId: resolvedCategoryId,
          name: data.name.trim(),
          normalizedName,
          category: resolvedCategory,
          kcalPer100g: data.kcalPer100g,
          proteinPer100g: data.proteinPer100g,
          carbsPer100g: data.carbsPer100g,
          fatPer100g: data.fatPer100g,
          defaultCookingStyle: data.defaultCookingStyle,
          imageUrl: saved.imageUrl,
          thumbUrl: saved.thumbUrl,
          isActive: true,
        },
      });

      await Promise.all([
        bumpCacheVersion(this.cache, cacheKeys.foodsCatalogVersion()),
        this.cache.del(cacheKeys.adminMonitorStats()),
      ]);
      return toFoodItemDTO(food);
    } catch (err) {
      await this.storage.deleteByUrls(saved.imageUrl, saved.thumbUrl);
      throw err;
    }
  }

  async updateAdminFood(
    id: string,
    data: UpdateFoodItemBody,
    imageBuffer: Buffer | null
  ): Promise<FoodItemDTO> {
    const existing = await this.prisma.foodItem.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundError(FOOD_MESSAGES.NOT_FOUND);
    }

    const nextName = data.name?.trim() ?? existing.name;
    const nextNormalizedName = normalizeFoodName(nextName);
    if (nextNormalizedName !== existing.normalizedName) {
      const conflict = await this.prisma.foodItem.findUnique({
        where: { normalizedName: nextNormalizedName },
        select: { id: true },
      });
      if (conflict && conflict.id !== existing.id) {
        throw new ConflictError(FOOD_MESSAGES.DUPLICATE_FOOD);
      }
    }

    let uploaded: SavedImagePair | null = null;
    if (imageBuffer) {
      const processed = await processFoodImage(imageBuffer);
      uploaded = await this.storage.savePair(
        processed.fullBuffer,
        processed.thumbBuffer,
        "foods"
      );
    }

    try {
      let nextCategory = data.category?.trim() ?? existing.category;
      let nextCategoryId =
        data.categoryId !== undefined ? data.categoryId : existing.categoryId;
      if (
        (data.categoryId !== undefined || data.category !== undefined) &&
        typeof this.prisma.foodCategory?.findUnique === "function"
      ) {
        const matchedCat =
          data.categoryId
            ? await this.prisma.foodCategory.findUnique({
                where: { id: data.categoryId },
                select: { id: true, name: true },
              })
            : data.category?.trim()
              ? await this.prisma.foodCategory.findUnique({
                  where: { normalizedName: data.category.trim().toLowerCase() },
                  select: { id: true, name: true },
                })
              : null;
        if (matchedCat) {
          nextCategory = matchedCat.name;
          nextCategoryId = matchedCat.id;
        }
      }
      const updated = await this.prisma.foodItem.update({
        where: { id: existing.id },
        data: {
          name: nextName,
          normalizedName: nextNormalizedName,
          category: nextCategory,
          categoryId: nextCategoryId,
          kcalPer100g: data.kcalPer100g ?? existing.kcalPer100g,
          proteinPer100g: data.proteinPer100g ?? existing.proteinPer100g,
          carbsPer100g: data.carbsPer100g ?? existing.carbsPer100g,
          fatPer100g: data.fatPer100g ?? existing.fatPer100g,
          defaultCookingStyle:
            data.defaultCookingStyle ?? existing.defaultCookingStyle,
          isActive: data.isActive ?? existing.isActive,
          ...(uploaded
            ? {
                imageUrl: uploaded.imageUrl,
                thumbUrl: uploaded.thumbUrl,
              }
            : {}),
        },
      });

      if (uploaded) {
        await this.storage.deleteByUrls(existing.imageUrl, existing.thumbUrl);
      }

      await Promise.all([
        bumpCacheVersion(this.cache, cacheKeys.foodsCatalogVersion()),
        this.cache.del(cacheKeys.adminMonitorStats()),
      ]);
      return toFoodItemDTO(updated);
    } catch (err) {
      if (uploaded) {
        await this.storage.deleteByUrls(uploaded.imageUrl, uploaded.thumbUrl);
      }
      throw err;
    }
  }

  async archiveAdminFood(
    id: string
  ): Promise<{ archived: true; id: string }> {
    const existing = await this.prisma.foodItem.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundError(FOOD_MESSAGES.NOT_FOUND);
    }

    await this.prisma.foodItem.update({
      where: { id: existing.id },
      data: { isActive: false },
    });

    await bumpCacheVersion(this.cache, cacheKeys.foodsCatalogVersion());
    return { archived: true, id: existing.id };
  }

  async createFoodRequest(
    userId: string,
    data: CreateFoodRequestBody,
    imageBuffer: Buffer | null
  ): Promise<FoodRequestDTO> {
    const siteSettings = await this.settings?.getSettings();
    if (siteSettings && !siteSettings.foodRequestsEnabled) {
      throw new ForbiddenError(
        "Food requests are currently disabled by the administrator."
      );
    }
    const maxPending =
      siteSettings?.maxPendingFoodRequests ??
      FOOD_LIMITS.MAX_PENDING_REQUESTS_PER_USER;
    const normalizedName = normalizeFoodName(data.name);

    let uploaded: SavedImagePair | null = null;
    if (imageBuffer) {
      const processed = await processFoodImage(imageBuffer);
      uploaded = await this.storage.savePair(
        processed.fullBuffer,
        processed.thumbBuffer,
        "requests"
      );
    }

    try {
      const created = await this.prisma.$transaction(async (tx) => {
        if (
          typeof (tx as unknown as { $executeRaw?: unknown }).$executeRaw ===
          "function"
        ) {
          await (
            tx as unknown as {
              $executeRaw: (
                strings: TemplateStringsArray,
                ...values: unknown[]
              ) => Promise<unknown>;
            }
          ).$executeRaw`SELECT 1 FROM "User" WHERE id = ${userId} FOR UPDATE`;
        }

        const [pendingCount, catalogDuplicate, pendingDuplicate] =
          await Promise.all([
            tx.foodRequest.count({
              where: { requesterId: userId, status: FoodRequestStatus.PENDING },
            }),
            tx.foodItem.findUnique({
              where: { normalizedName },
              select: { id: true },
            }),
            tx.foodRequest.findFirst({
              where: {
                requesterId: userId,
                normalizedName,
                status: FoodRequestStatus.PENDING,
              },
              select: { id: true },
            }),
          ]);

        if (pendingCount >= maxPending) {
          throw new BadRequestError(
            `You already have ${maxPending} pending food requests. Please wait for review.`
          );
        }
        if (catalogDuplicate) {
          throw new ConflictError(FOOD_MESSAGES.REQUEST_DUPLICATE_CATALOG);
        }
        if (pendingDuplicate) {
          throw new ConflictError(FOOD_MESSAGES.REQUEST_DUPLICATE_PENDING);
        }

        return tx.foodRequest.create({
          data: {
            requesterId: userId,
            name: data.name.trim(),
            normalizedName,
            category: data.category?.trim() || null,
            note: data.note?.trim() || null,
            suggestedKcalPer100g: data.suggestedKcalPer100g ?? null,
            suggestedProteinPer100g: data.suggestedProteinPer100g ?? null,
            suggestedCarbsPer100g: data.suggestedCarbsPer100g ?? null,
            suggestedFatPer100g: data.suggestedFatPer100g ?? null,
            suggestedCookingStyle: data.suggestedCookingStyle ?? null,
            imageUrl: uploaded?.imageUrl ?? null,
            thumbUrl: uploaded?.thumbUrl ?? null,
            status: FoodRequestStatus.PENDING,
          },
        });
      });

      const dto = toFoodRequestDTO(created);

      if (this.notifications) {
        const activeAdmins = await this.prisma.user.findMany({
          where: { role: Role.ADMIN, status: UserStatus.ACTIVE },
          select: { id: true },
        });
        const adminIds = activeAdmins.map((a) => a.id);
        if (adminIds.length > 0) {
          void this.notifications
            .notifyUsers(adminIds, {
              type: "FOOD_REQUEST_CREATED",
              title: "New food request",
              body: `A user requested "${dto.name}" to be added to the catalog.`,
              url: "/admin/requests",
            })
            .catch(() => undefined);
        }
      }

      return dto;
    } catch (err) {
      if (uploaded) {
        await this.storage.deleteByUrls(uploaded.imageUrl, uploaded.thumbUrl);
      }
      throw err;
    }
  }

  async listMyFoodRequests(userId: string): Promise<FoodRequestDTO[]> {
    const rows = await this.prisma.foodRequest.findMany({
      where: { requesterId: userId },
      orderBy: [{ createdAt: "desc" }],
      take: 50,
    });
    return rows.map(toFoodRequestDTO);
  }

  async listAdminFoodRequests(
    query: AdminFoodRequestsQuery
  ): Promise<{ requests: FoodRequestDTO[]; nextCursor: string | null }> {
    const limit = query.limit ?? FOOD_LIMITS.PAGE_DEFAULT_LIMIT;
    const rows = await this.prisma.foodRequest.findMany({
      where: {
        ...(query.status ? { status: query.status } : {}),
      },
      include: {
        requester: { select: { name: true, email: true } },
      },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      take: limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
    });

    const hasMore = rows.length > limit;
    const pageRows = hasMore ? rows.slice(0, limit) : rows;
    const nextCursor = hasMore ? pageRows[pageRows.length - 1]?.id ?? null : null;

    return {
      requests: pageRows.map(toFoodRequestDTO),
      nextCursor,
    };
  }

  async approveFoodRequest(
    requestId: string,
    adminId: string,
    data: ApproveFoodRequestBody,
    imageBuffer: Buffer | null
  ): Promise<{ request: FoodRequestDTO; food: FoodItemDTO }> {
    let uploaded: SavedImagePair | null = null;
    if (imageBuffer) {
      const processed = await processFoodImage(imageBuffer);
      uploaded = await this.storage.savePair(
        processed.fullBuffer,
        processed.thumbBuffer,
        "foods"
      );
    }

    try {
      const result = await this.prisma.$transaction(async (tx) => {
        const existing = await tx.foodRequest.findUnique({
          where: { id: requestId },
        });
        if (!existing) {
          throw new NotFoundError(FOOD_MESSAGES.REQUEST_NOT_FOUND);
        }

        const claimed = await tx.foodRequest.updateMany({
          where: { id: requestId, status: FoodRequestStatus.PENDING },
          data: {
            status: FoodRequestStatus.APPROVED,
            reviewedById: adminId,
            reviewedAt: new Date(),
          },
        });

        if (claimed.count === 0) {
          throw new ConflictError(FOOD_MESSAGES.REQUEST_ALREADY_REVIEWED);
        }

        const imageUrl = uploaded?.imageUrl ?? existing.imageUrl;
        const thumbUrl = uploaded?.thumbUrl ?? existing.thumbUrl;
        if (!imageUrl || !thumbUrl) {
          throw new BadRequestError(FOOD_MESSAGES.IMAGE_REQUIRED);
        }

        const normalizedName = normalizeFoodName(data.name);
        const duplicateFood = await tx.foodItem.findUnique({
          where: { normalizedName },
          select: { id: true },
        });
        if (duplicateFood) {
          throw new ConflictError(FOOD_MESSAGES.DUPLICATE_FOOD);
        }

        const rawCategory = data.category?.trim() || inferFoodCategory(data.name);
        let resolvedCategory = rawCategory;
        let resolvedCategoryId: string | null = null;
        if (typeof tx.foodCategory?.findUnique === "function") {
          const matchedCat = await tx.foodCategory.findUnique({
            where: { normalizedName: rawCategory.toLowerCase() },
            select: { id: true, name: true },
          });
          if (matchedCat) {
            resolvedCategory = matchedCat.name;
            resolvedCategoryId = matchedCat.id;
          }
        }

        const food = await tx.foodItem.create({
          data: {
            createdById: adminId,
            categoryId: resolvedCategoryId,
            name: data.name.trim(),
            normalizedName,
            category: resolvedCategory,
            kcalPer100g: data.kcalPer100g,
            proteinPer100g: data.proteinPer100g,
            carbsPer100g: data.carbsPer100g,
            fatPer100g: data.fatPer100g,
            defaultCookingStyle: data.defaultCookingStyle,
            imageUrl,
            thumbUrl,
            isActive: true,
          },
        });

        const updatedRequest = await tx.foodRequest.update({
          where: { id: requestId },
          data: {
            foodItemId: food.id,
            ...(uploaded
              ? { imageUrl: uploaded.imageUrl, thumbUrl: uploaded.thumbUrl }
              : {}),
          },
        });

        return {
          request: toFoodRequestDTO(updatedRequest),
          food: toFoodItemDTO(food),
          replacedRequestUrls:
            uploaded && existing.imageUrl
              ? [existing.imageUrl, existing.thumbUrl]
              : [],
        };
      });

      if (result.replacedRequestUrls.length > 0) {
        await this.storage.deleteByUrls(...result.replacedRequestUrls);
      }

      await Promise.all([
        bumpCacheVersion(this.cache, cacheKeys.foodsCatalogVersion()),
        this.cache.del(cacheKeys.adminMonitorStats()),
      ]);

      if (this.notifications) {
        void this.notifications
          .notifyUsers([result.request.requesterId], {
            type: "FOOD_REQUEST_APPROVED",
            title: "Food request approved",
            body: `"${result.food.name}" was approved and added to the global catalog.`,
            url: "/dashboard",
          })
          .catch(() => undefined);
      }

      return { request: result.request, food: result.food };
    } catch (err) {
      if (uploaded) {
        await this.storage.deleteByUrls(uploaded.imageUrl, uploaded.thumbUrl);
      }
      throw err;
    }
  }

  async rejectFoodRequest(
    requestId: string,
    adminId: string,
    rejectionReason: string
  ): Promise<FoodRequestDTO> {
    const { updated, oldUrls } = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.foodRequest.findUnique({
        where: { id: requestId },
        select: { id: true, imageUrl: true, thumbUrl: true },
      });
      if (!existing) {
        throw new NotFoundError(FOOD_MESSAGES.REQUEST_NOT_FOUND);
      }

      const claimed = await tx.foodRequest.updateMany({
        where: { id: requestId, status: FoodRequestStatus.PENDING },
        data: {
          status: FoodRequestStatus.REJECTED,
          reviewedById: adminId,
          reviewedAt: new Date(),
          rejectionReason: rejectionReason.trim(),
          imageUrl: null,
          thumbUrl: null,
        },
      });

      if (claimed.count === 0) {
        throw new ConflictError(FOOD_MESSAGES.REQUEST_ALREADY_REVIEWED);
      }

      const row = await tx.foodRequest.findUnique({
        where: { id: requestId },
      });
      return {
        updated: toFoodRequestDTO(row!),
        oldUrls: [existing.imageUrl, existing.thumbUrl],
      };
    });

    await Promise.all([
      this.storage.deleteByUrls(...oldUrls),
      this.cache.del(cacheKeys.adminMonitorStats()),
    ]);

    if (this.notifications) {
      void this.notifications
        .notifyUsers([updated.requesterId], {
          type: "FOOD_REQUEST_REJECTED",
          title: "Food request rejected",
          body: `"${updated.name}" was rejected: ${updated.rejectionReason}`,
          url: "/dashboard",
        })
        .catch(() => undefined);
    }

    return updated;
  }
}
