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
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);

  const isFailed = !src || failedSrc === src;
  const isLoaded = Boolean(src && loadedSrc === src);

  if (isFailed) {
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
    <div
      className={cn(
        "relative shrink-0 overflow-hidden rounded-lg border border-border/60 bg-muted/30",
        className
      )}
    >
      {!isLoaded && (
        <span
          aria-hidden="true"
          className="kcalio-skeleton absolute inset-0 block"
        />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        key={src}
        src={src}
        alt={alt}
        loading="lazy"
        onLoad={() => setLoadedSrc(src)}
        onError={() => setFailedSrc(src)}
        className={cn(
          "size-full object-cover transition-opacity duration-200",
          isLoaded ? "opacity-100" : "opacity-0"
        )}
      />
    </div>
  );
}
