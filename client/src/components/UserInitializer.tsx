"use client";

import { useEffect, useState } from "react";
import { useStore } from "react-redux";
import { useAppDispatch, type AppDispatch, type RootState } from "@/store";
import { useGetProfileQuery } from "@/store/api/authApi";
import { setUser } from "@/store/userSlice";
import type { UserProfile } from "@/types/user";

export function UserInitializer({
  initialUser,
}: {
  initialUser?: UserProfile | null;
}) {
  const dispatch = useAppDispatch();
  const store = useStore<RootState>();

  // Hydrate Redux user synchronously before sibling children render
  useState(() => {
    if (initialUser) {
      const appDispatch = store.dispatch as AppDispatch;
      if (!store.getState().user.user) {
        appDispatch(setUser(initialUser));
      }
    }
    return true;
  });

  // Fetch full profile (with streaks & badges) in the background and stay subscribed
  useGetProfileQuery(undefined);

  useEffect(() => {
    if (initialUser) {
      dispatch(setUser(initialUser));
    }
  }, [dispatch, initialUser]);

  return null;
}
