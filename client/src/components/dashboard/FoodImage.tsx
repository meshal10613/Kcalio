"use client";

import { useState } from "react";
import { Utensils } from "lucide-react";
import { cn } from "@/lib/utils";

interface FoodImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  iconClassName?: string;
}

export function FoodImage({
  src,
  alt,
  className,
  iconClassName,
}: FoodImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={cn(
          "flex shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/40 text-muted-foreground",
          className
        )}
        aria-label={alt}
      >
        <Utensils className={cn("size-4", iconClassName)} aria-hidden="true" />
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={cn(
        "shrink-0 rounded-lg border border-border/60 object-cover bg-muted/30",
        className
      )}
    />
  );
}
