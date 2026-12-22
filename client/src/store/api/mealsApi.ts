import { baseApi } from "@/store/api/baseApi";
import type { CookingStyle, MealPeriod } from "@/types/enum";
import type { FoodItemDTO } from "@/types/food";
import type { MealLogDTO } from "@/types/meal";

export interface GetMealsParams {
  date?: string;
  from?: string;
  to?: string;
}

export interface CreateMealPayload {
  date: string;
  period: MealPeriod;
  foodName: string;
  category?: string;
  grams: number;
  kcalPer100g: number;
  cookingStyle: CookingStyle;
  notes?: string;
}

export interface UpdateMealPayload extends Partial<CreateMealPayload> {
  id: string;
}

export interface CreateFoodPayload {
  name: string;
  category?: string;
  kcalPer100g: number;
  proteinPer100g?: number;
  carbsPer100g?: number;
  fatPer100g?: number;
  defaultCookingStyle?: CookingStyle;
}

export const mealsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getMeals: builder.query<{ meals: MealLogDTO[] }, GetMealsParams | void>({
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
      invalidatesTags: ["Meals", "DashboardStats"],
    }),

    updateMeal: builder.mutation<{ meal: MealLogDTO }, UpdateMealPayload>({
      query: ({ id, ...body }) => ({
        url: `/meals/${id}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Meals", "DashboardStats"],
    }),

    deleteMeal: builder.mutation<{ deleted: boolean; id: string }, string>({
      query: (id) => ({
        url: `/meals/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Meals", "DashboardStats"],
    }),

    getFoods: builder.query<{ foods: FoodItemDTO[] }, void>({
      query: () => "/foods",
      providesTags: ["Foods"],
    }),

    addFood: builder.mutation<{ food: FoodItemDTO }, CreateFoodPayload>({
      query: (body) => ({
        url: "/foods",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Foods"],
    }),
  }),
});

export const {
  useGetMealsQuery,
  useAddMealMutation,
  useUpdateMealMutation,
  useDeleteMealMutation,
  useGetFoodsQuery,
  useAddFoodMutation,
} = mealsApi;
