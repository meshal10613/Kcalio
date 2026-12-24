-- DropIndex
DROP INDEX "Exercise_muscles_trgm_idx";

-- DropIndex
DROP INDEX "Exercise_name_trgm_idx";

-- DropIndex
DROP INDEX "FoodItem_category_trgm_idx";

-- DropIndex
DROP INDEX "FoodItem_name_trgm_idx";

-- AlterTable
ALTER TABLE "FoodItem" ADD COLUMN     "categoryId" TEXT;

-- AlterTable
ALTER TABLE "Session" ADD COLUMN     "refreshToken" TEXT;

-- AlterTable
ALTER TABLE "User" DROP COLUMN "preferredLanguage",
DROP COLUMN "themePreference";

-- CreateTable
CREATE TABLE "FoodCategory" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "normalizedName" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "imageUrl" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FoodCategory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "FoodCategory_normalizedName_key" ON "FoodCategory"("normalizedName");

-- CreateIndex
CREATE UNIQUE INDEX "FoodCategory_slug_key" ON "FoodCategory"("slug");

-- CreateIndex
CREATE INDEX "FoodCategory_isActive_sortOrder_idx" ON "FoodCategory"("isActive", "sortOrder");

-- CreateIndex
CREATE INDEX "FoodItem_categoryId_idx" ON "FoodItem"("categoryId");

-- AddForeignKey
ALTER TABLE "FoodItem" ADD CONSTRAINT "FoodItem_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "FoodCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;

