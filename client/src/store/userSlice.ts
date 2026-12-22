import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { UserProfile } from "@/types/user";

interface UserState {
  user: UserProfile | null;
  isInitialized: boolean;
}

const initialState: UserState = {
  user: null,
  isInitialized: false,
};

const userSlice = createSlice({
  name: "user",
  initialState,
  reducers: {
    setUser(state, action: PayloadAction<UserProfile | null>) {
      state.user = action.payload;
      state.isInitialized = true;
    },
    updateUserFields(state, action: PayloadAction<Partial<UserProfile>>) {
      if (state.user) {
        state.user = { ...state.user, ...action.payload };
      }
    },
    clearUser(state) {
      state.user = null;
      state.isInitialized = true;
    },
  },
});

export const { setUser, updateUserFields, clearUser } = userSlice.actions;
export default userSlice.reducer;
