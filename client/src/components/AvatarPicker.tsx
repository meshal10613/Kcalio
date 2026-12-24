"use client";

import Image from "next/image";
import { Check, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { getAvatarsForGender } from "@/lib/avatars";
import { cn } from "@/lib/utils";
import { Gender } from "@/types/enum";

interface AvatarPickerProps {
  gender: Gender | "" | null | undefined;
  selectedAvatar: string | null | undefined;
  onSelect: (avatarId: string) => void;
  className?: string;
}

export function AvatarPicker({
  gender,
  selectedAvatar,
  onSelect,
  className,
}: AvatarPickerProps) {
  const resolvedGender: Gender | null =
    gender === Gender.MAN || gender === Gender.WOMAN ? gender : null;
  const options = getAvatarsForGender(resolvedGender);

  if (!resolvedGender) {
    return (
      <div
        className={cn(
          "flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/25 px-4 py-6 text-center",
          className
        )}
      >
        <Sparkles className="mb-1.5 size-5 text-primary" aria-hidden="true" />
        <p className="text-sm font-medium text-foreground">
          Select Man or Woman first
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Profile avatars are curated automatically to match your gender. Custom
          uploads are disabled for privacy and security.
        </p>
      </div>
    );
  }

  return (
    <div className={cn("space-y-2.5", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-medium text-foreground">
            Choose Your Profile Avatar
          </p>
          <p className="text-xs text-muted-foreground">
            Showing {options.length}{" "}
            {resolvedGender === Gender.WOMAN ? "women" : "men"} portraits (ages
            15–40 · 1:1 square · preset library only)
          </p>
        </div>
        <Badge variant="outline" className="text-[11px] font-medium">
          {resolvedGender === Gender.WOMAN ? "Women Collection" : "Men Collection"}
        </Badge>
      </div>

      <div
        role="radiogroup"
        aria-label="Choose profile avatar"
        className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6"
      >
        {options.map((opt) => {
          const isSelected = selectedAvatar === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              aria-label={`${opt.label} (${opt.ageHint})`}
              onClick={() => onSelect(opt.id)}
              className={cn(
                "group relative aspect-square overflow-hidden rounded-2xl border-2 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                isSelected
                  ? "border-primary shadow-md ring-2 ring-primary/30"
                  : "border-border/70 hover:scale-[1.03] hover:border-primary/50"
              )}
            >
              <Image
                src={opt.src}
                alt={`${opt.label} portrait`}
                fill
                sizes="(max-width: 640px) 30vw, (max-width: 1024px) 18vw, 12vw"
                className="object-cover transition-transform duration-300 group-hover:scale-105"
                unoptimized
              />
              {isSelected && (
                <span className="absolute right-1.5 top-1.5 flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm">
                  <Check className="size-3.5 stroke-[3]" aria-hidden="true" />
                </span>
              )}
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent px-1.5 pb-1 pt-3 text-center text-[10px] font-medium text-white">
                {opt.ageHint}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
