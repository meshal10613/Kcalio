"use client";

import { useEffect, useRef } from "react";
import { useAppDispatch } from "@/store";
import { useGetProfileQuery } from "@/store/api/authApi";
import { setUser } from "@/store/userSlice";
import { Role } from "@/types/enum";
import type { UserProfile } from "@/types/user";

export function UserInitializer({
  initialUser,
}: {
  initialUser?: UserProfile | null;
}) {
  const dispatch = useAppDispatch();
  const lastUserIdRef = useRef<string | null>(null);

  const hasCompleteProfile = Boolean(
    initialUser &&
      (initialUser.role === Role.ADMIN || Array.isArray(initialUser.badges))
  );

  useGetProfileQuery(undefined, {
    skip: hasCompleteProfile,
  });

  useEffect(() => {
    if (initialUser && lastUserIdRef.current !== initialUser.id) {
      lastUserIdRef.current = initialUser.id;
      dispatch(setUser(initialUser));
    } else if (initialUser) {
      dispatch(setUser(initialUser));
    }
  }, [dispatch, initialUser]);

  return null;
}
