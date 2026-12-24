import { baseApi } from "@/store/api/baseApi";
import { MealPeriod, type CookingStyle } from "@/types/enum";
import type {
  FoodItemDTO,
  FoodRequestDTO,
  FoodRequestStatus,
} from "@/types/food";
import type { MealLogDTO, MealSlotDefinition } from "@/types/meal";

export interface GetMealsParams {
  date?: string;
  from?: string;
  to?: string;
}

export interface CreateMealPayload {
  date?: string;
  eatenAt?: string;
  slot?: MealPeriod;
  period?: MealPeriod;
  foodItemId: string;
  grams: number;
  cookingStyle: CookingStyle;
  notes?: string;
}

export interface UpdateMealPayload {
  id: string;
  date?: string;
  eatenAt?: string | null;
  slot?: MealPeriod;
  period?: MealPeriod;
  foodItemId?: string;
  grams?: number;
  cookingStyle?: CookingStyle;
  notes?: string;
}

export interface GetFoodsParams {
  search?: string;
  category?: string;
  cursor?: string;
  limit?: number;
}

export interface GetAdminFoodsParams extends GetFoodsParams {
  needsImage?: boolean;
  includeArchived?: boolean;
}

export interface GetAdminFoodRequestsParams {
  status?: FoodRequestStatus;
  cursor?: string;
  limit?: number;
}

export const mealsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getMealSlots: builder.query<{ slots: MealSlotDefinition[] }, void>({
      query: () => "/meals/slots",
      keepUnusedDataFor: 3600,
    }),

    getMeals: builder.query<
      { meals: MealLogDTO[]; slots?: MealSlotDefinition[] },
      GetMealsParams | void
    >({
      query: (params) => {
        const qs = new URLSearchParams();
        if (params?.date) qs.set("date", params.date);
        if (params?.from) qs.set("from", params.from);
        if (params?.to) qs.set("to", params.to);
        const queryStr = qs.toString();
        return `/meals${queryStr ? `?${queryStr}` : ""}`;
      },
      providesTags: ["Meals"],
    }),

    addMeal: builder.mutation<{ meal: MealLogDTO }, CreateMealPayload>({
      query: (body) => ({
        url: "/meals",
        method: "POST",
        body,
      }),
      async onQueryStarted(payload, { dispatch, getState, queryFulfilled }) {
        const state = getState();
        const cachedArgs = mealsApi.util.selectCachedArgsForQuery(
          state,
          "getMeals"
        );
        const tempId = `temp-${Date.now()}`;
        const optimisticDate = payload.date ?? new Date().toISOString().slice(0, 10);
        const optimisticSlot = payload.slot ?? payload.period ?? MealPeriod.LUNCH;
        const optimisticMeal: MealLogDTO = {
          id: tempId,
          userId: "",
          foodItemId: payload.foodItemId,
          date: optimisticDate,
          eatenAt: payload.eatenAt ?? null,
          period: optimisticSlot,
          slot: optimisticSlot,
          foodName: "Saving meal...",
          foodImageUrl: null,
          category: "Meals",
          grams: payload.grams,
          kcalPer100g: 0,
          totalKcal: 0,
          proteinGrams: null,
          carbsGrams: null,
          fatGrams: null,
          macrosEstimated: false,
          cookingStyle: payload.cookingStyle,
          notes: payload.notes ?? null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        const patches = cachedArgs
          .filter((arg) => !arg?.date || arg.date === optimisticDate)
          .map((arg) =>
            dispatch(
              mealsApi.util.updateQueryData("getMeals", arg, (draft) => {
                draft.meals.unshift(optimisticMeal);
              })
            )
          );

        try {
          const { data } = await queryFulfilled;
          for (const arg of cachedArgs) {
            dispatch(
              mealsApi.util.updateQueryData("getMeals", arg, (draft) => {
                const idx = draft.meals.findIndex((m) => m.id === tempId);
                if (idx !== -1) {
                  draft.meals[idx] = data.meal;
                }
              })
            );
          }
        } catch {
          for (const patch of patches) {
            patch.undo();
          }
        }
      },
      invalidatesTags: ["Meals", "DashboardStats", "UserProfile"],
    }),

    updateMeal: builder.mutation<{ meal: MealLogDTO }, UpdateMealPayload>({
      query: ({ id, ...body }) => ({
        url: `/meals/${id}`,
        method: "PATCH",
        body,
      }),
      async onQueryStarted({ id, ...updates }, { dispatch, getState, queryFulfilled }) {
        const state = getState();
        const cachedArgs = mealsApi.util.selectCachedArgsForQuery(
          state,
          "getMeals"
        );
        const patches = cachedArgs.map((arg) =>
          dispatch(
            mealsApi.util.updateQueryData("getMeals", arg, (draft) => {
              const target = draft.meals.find((m) => m.id === id);
              if (target) {
                if (updates.grams !== undefined) target.grams = updates.grams;
                if (updates.cookingStyle !== undefined) {
                  target.cookingStyle = updates.cookingStyle;
                }
                if (updates.notes !== undefined) target.notes = updates.notes;
                if (updates.slot ?? updates.period) {
                  const nextSlot = updates.slot ?? updates.period!;
                  target.period = nextSlot;
                  target.slot = nextSlot;
                }
              }
            })
          )
        );
        try {
          const { data } = await queryFulfilled;
          for (const arg of cachedArgs) {
            dispatch(
              mealsApi.util.updateQueryData("getMeals", arg, (draft) => {
                const idx = draft.meals.findIndex((m) => m.id === id);
                if (idx !== -1) {
                  draft.meals[idx] = data.meal;
                }
              })
            );
          }
        } catch {
          for (const patch of patches) {
            patch.undo();
          }
        }
      },
      invalidatesTags: ["Meals", "DashboardStats", "UserProfile"],
    }),

    deleteMeal: builder.mutation<{ deleted: boolean; id: string }, string>({
      query: (id) => ({
        url: `/meals/${id}`,
        method: "DELETE",
      }),
      async onQueryStarted(id, { dispatch, getState, queryFulfilled }) {
        const state = getState();
        const cachedArgs = mealsApi.util.selectCachedArgsForQuery(
          state,
          "getMeals"
        );
        const patches = cachedArgs.map((arg) =>
          dispatch(
            mealsApi.util.updateQueryData("getMeals", arg, (draft) => {
              const idx = draft.meals.findIndex((m) => m.id === id);
              if (idx !== -1) {
                draft.meals.splice(idx, 1);
              }
            })
          )
        );
        try {
          await queryFulfilled;
        } catch {
          for (const patch of patches) {
            patch.undo();
          }
        }
      },
      invalidatesTags: ["Meals", "DashboardStats", "UserProfile"],
    }),

    getFoods: builder.query<
      { foods: FoodItemDTO[]; nextCursor: string | null },
      GetFoodsParams | void
    >({
      query: (params) => {
        const qs = new URLSearchParams();
        if (params?.search) qs.set("search", params.search);
        if (params?.category) qs.set("category", params.category);
        if (params?.cursor) qs.set("cursor", params.cursor);
        if (params?.limit) qs.set("limit", String(params.limit));
        const queryStr = qs.toString();
        return `/foods${queryStr ? `?${queryStr}` : ""}`;
      },
      providesTags: ["Foods"],
    }),

    getMyFoodRequests: builder.query<{ requests: FoodRequestDTO[] }, void>({
      query: () => "/food-requests/mine",
      providesTags: ["FoodRequests"],
    }),

    createFoodRequest: builder.mutation<{ request: FoodRequestDTO }, FormData>({
      query: (formData) => ({
        url: "/food-requests",
        method: "POST",
        body: formData,
      }),
      invalidatesTags: ["FoodRequests", "AdminFoodRequests"],
    }),

    getAdminFoods: builder.query<
      { foods: FoodItemDTO[]; nextCursor: string | null },
      GetAdminFoodsParams | void
    >({
      query: (params) => {
        const qs = new URLSearchParams();
        if (params?.search) qs.set("search", params.search);
        if (params?.category) qs.set("category", params.category);
        if (params?.needsImage) qs.set("needsImage", "true");
        if (params?.includeArchived) qs.set("includeArchived", "true");
        if (params?.cursor) qs.set("cursor", params.cursor);
        if (params?.limit) qs.set("limit", String(params.limit));
        const queryStr = qs.toString();
        return `/admin/foods${queryStr ? `?${queryStr}` : ""}`;
      },
      providesTags: ["AdminFoods", "Foods"],
    }),

    createAdminFood: builder.mutation<{ food: FoodItemDTO }, FormData>({
      query: (formData) => ({
        url: "/admin/foods",
        method: "POST",
        body: formData,
      }),
      invalidatesTags: ["AdminFoods", "Foods"],
    }),

    updateAdminFood: builder.mutation<
      { food: FoodItemDTO },
      { id: string; formData: FormData }
    >({
      query: ({ id, formData }) => ({
        url: `/admin/foods/${id}`,
        method: "PATCH",
        body: formData,
      }),
      invalidatesTags: ["AdminFoods", "Foods"],
    }),

    archiveAdminFood: builder.mutation<
      { archived: true; id: string },
      string
    >({
      query: (id) => ({
        url: `/admin/foods/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["AdminFoods", "Foods"],
    }),

    getAdminFoodRequests: builder.query<
      { requests: FoodRequestDTO[]; nextCursor: string | null },
      GetAdminFoodRequestsParams | void
    >({
      query: (params) => {
        const qs = new URLSearchParams();
        if (params?.status) qs.set("status", params.status);
        if (params?.cursor) qs.set("cursor", params.cursor);
        if (params?.limit) qs.set("limit", String(params.limit));
        const queryStr = qs.toString();
        return `/admin/food-requests${queryStr ? `?${queryStr}` : ""}`;
      },
      providesTags: ["AdminFoodRequests"],
    }),

    approveFoodRequest: builder.mutation<
      { request: FoodRequestDTO; food: FoodItemDTO },
      { id: string; formData: FormData }
    >({
      query: ({ id, formData }) => ({
        url: `/admin/food-requests/${id}/approve`,
        method: "POST",
        body: formData,
      }),
      invalidatesTags: [
        "AdminFoodRequests",
        "FoodRequests",
        "AdminFoods",
        "Foods",
      ],
    }),

    rejectFoodRequest: builder.mutation<
      { request: FoodRequestDTO },
      { id: string; rejectionReason: string }
    >({
      query: ({ id, rejectionReason }) => ({
        url: `/admin/food-requests/${id}/reject`,
        method: "POST",
        body: { rejectionReason },
      }),
      invalidatesTags: ["AdminFoodRequests", "FoodRequests"],
    }),
  }),
});

export const {
  useGetMealSlotsQuery,
  useGetMealsQuery,
  useAddMealMutation,
  useUpdateMealMutation,
  useDeleteMealMutation,
  useGetFoodsQuery,
  useLazyGetFoodsQuery,
  useGetMyFoodRequestsQuery,
  useCreateFoodRequestMutation,
  useGetAdminFoodsQuery,
  useLazyGetAdminFoodsQuery,
  useCreateAdminFoodMutation,
  useUpdateAdminFoodMutation,
  useArchiveAdminFoodMutation,
  useGetAdminFoodRequestsQuery,
  useLazyGetAdminFoodRequestsQuery,
  useApproveFoodRequestMutation,
  useRejectFoodRequestMutation,
} = mealsApi;
