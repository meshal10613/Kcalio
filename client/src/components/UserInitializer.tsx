"use client";

import { useEffect } from "react";
import { useAppDispatch } from "@/store";
import { useGetProfileQuery } from "@/store/api/authApi";
import { setUser } from "@/store/userSlice";
import type { UserProfile } from "@/types/user";

export function UserInitializer({
  initialUser,
}: {
  initialUser?: UserProfile | null;
}) {
  const dispatch = useAppDispatch();

  useGetProfileQuery(undefined, {
    skip: Boolean(initialUser),
  });

  useEffect(() => {
    if (initialUser) {
      dispatch(setUser(initialUser));
    }
  }, [dispatch, initialUser]);

  return null;
}
