import { baseApi } from "@/store/api/baseApi";

export interface FoodCategoryDTO {
  id: string;
  name: string;
  normalizedName: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
  foodCount?: number;
  createdAt: string;
  updatedAt: string;
}

export const categoriesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getCategories: builder.query<{ categories: FoodCategoryDTO[] }, void>({
      query: () => "/categories",
      providesTags: ["Foods"],
      keepUnusedDataFor: 300,
    }),
    getAdminCategories: builder.query<
      { categories: FoodCategoryDTO[] },
      { includeArchived?: boolean } | void
    >({
      query: (params) =>
        params?.includeArchived
          ? "/admin/categories?includeArchived=true"
          : "/admin/categories",
      providesTags: ["Foods"],
    }),
    createAdminCategory: builder.mutation<
      { category: FoodCategoryDTO },
      {
        name: string;
        description?: string | null;
        imageUrl?: string | null;
        sortOrder?: number;
      }
    >({
      query: (body) => ({
        url: "/admin/categories",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Foods"],
    }),
    updateAdminCategory: builder.mutation<
      { category: FoodCategoryDTO },
      {
        id: string;
        name?: string;
        description?: string | null;
        imageUrl?: string | null;
        sortOrder?: number;
        isActive?: boolean;
      }
    >({
      query: ({ id, ...body }) => ({
        url: `/admin/categories/${id}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Foods"],
    }),
    archiveAdminCategory: builder.mutation<
      { category: FoodCategoryDTO },
      string
    >({
      query: (id) => ({
        url: `/admin/categories/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Foods"],
    }),
  }),
});

export const {
  useGetCategoriesQuery,
  useGetAdminCategoriesQuery,
  useCreateAdminCategoryMutation,
  useUpdateAdminCategoryMutation,
  useArchiveAdminCategoryMutation,
} = categoriesApi;
