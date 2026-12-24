"use client";

import Image from "next/image";
import { resolveUserAvatarSrc } from "@/lib/avatars";
import { cn } from "@/lib/utils";
import type { Gender, Role } from "@/types/enum";

interface UserAvatarProps {
  id?: string | null;
  role?: Role | null;
  name?: string | null;
  gender?: Gender | null;
  avatar?: string | null;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  rounded?: "md" | "lg" | "xl" | "2xl" | "full";
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<UserAvatarProps["size"]>, { box: string; px: number; text: string }> = {
  xs: { box: "size-6", px: 24, text: "text-[10px]" },
  sm: { box: "size-8", px: 32, text: "text-[11px]" },
  md: { box: "size-10", px: 40, text: "text-xs" },
  lg: { box: "size-14", px: 56, text: "text-base" },
  xl: { box: "size-20", px: 80, text: "text-xl" },
};

const ROUNDED_CLASSES: Record<NonNullable<UserAvatarProps["rounded"]>, string> = {
  md: "rounded-md",
  lg: "rounded-lg",
  xl: "rounded-xl",
  "2xl": "rounded-2xl",
  full: "rounded-full",
};

export function UserAvatar({
  id,
  role,
  name,
  gender,
  avatar,
  size = "md",
  rounded = "xl",
  className,
}: UserAvatarProps) {
  const src = resolveUserAvatarSrc({ id, role, gender, avatar });
  const sizeMeta = SIZE_CLASSES[size];
  const initials = (name || "KC")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  return (
    <div
      className={cn(
        "relative aspect-square shrink-0 overflow-hidden border border-border/70 bg-muted shadow-2xs",
        sizeMeta.box,
        ROUNDED_CLASSES[rounded],
        className
      )}
    >
      {src ? (
        <Image
          src={src}
          alt={name ? `${name}'s avatar` : "User avatar"}
          width={sizeMeta.px}
          height={sizeMeta.px}
          className="size-full object-cover"
          unoptimized
        />
      ) : (
        <div
          className={cn(
            "flex size-full items-center justify-center bg-primary/12 font-semibold text-primary",
            sizeMeta.text
          )}
        >
          {initials || "KC"}
        </div>
      )}
    </div>
  );
}
