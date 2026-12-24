import { FoodRequestStatus } from "../../lib/nutrition";

export const FOOD_LIMITS = {
  NAME_MAX: 120,
  CATEGORY_MAX: 60,
  KCAL_MAX: 1000,
  MACRO_MAX: 100,
  NOTE_MAX: 300,
  REJECTION_REASON_MIN: 3,
  REJECTION_REASON_MAX: 300,
  MAX_PENDING_REQUESTS_PER_USER: 5,
  PAGE_DEFAULT_LIMIT: 24,
  PAGE_MAX_LIMIT: 100,
} as const;

export const FOOD_REQUEST_STATUS_VALUES = Object.values(FoodRequestStatus) as [
  FoodRequestStatus,
  ...FoodRequestStatus[],
];

export const FOOD_MESSAGES = {
  NOT_FOUND: "Food item not found.",
  IMAGE_REQUIRED: "A food image (JPEG, PNG, or WebP) is required.",
  DUPLICATE_FOOD: "A food item with this name already exists in the catalog.",
  REQUEST_NOT_FOUND: "Food request not found.",
  REQUEST_LIMIT_REACHED:
    "You already have 5 pending food requests. Please wait for an admin to review them.",
  REQUEST_DUPLICATE_CATALOG:
    "This food already exists in the global catalog.",
  REQUEST_DUPLICATE_PENDING:
    "You already have a pending request for this food.",
  REQUEST_ALREADY_REVIEWED:
    "This food request has already been reviewed by another administrator.",
  ARCHIVED: "Food item archived.",
} as const;
