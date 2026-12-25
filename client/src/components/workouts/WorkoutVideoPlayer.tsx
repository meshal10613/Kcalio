"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { WorkoutAnimationFigure } from "@/components/workouts/WorkoutAnimationFigure";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { WorkoutAnimationKey } from "@/types/enum";

interface WorkoutVideoPlayerProps {
  videoPath?: string | null;
  posterPath?: string | null;
  animationKey: WorkoutAnimationKey;
  name: string;
  cues?: string[];
  className?: string;
}

export function WorkoutVideoPlayer({
  videoPath,
  posterPath,
  animationKey,
  name,
  cues = [],
  className,
}: WorkoutVideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [posterError, setPosterError] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [userInitiatedPlay, setUserInitiatedPlay] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setIsVisible(entry.isIntersecting);
      },
      { threshold: 0.1, rootMargin: "200px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !videoPath) return;

    if (!isVisible && !video.paused) {
      video.pause();
    }
  }, [isVisible, videoPath]);

  function toggleManualPlay() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      setUserInitiatedPlay(true);
      void video.play().then(() => setIsPlaying(true)).catch(() => undefined);
    } else {
      video.pause();
      setIsPlaying(false);
    }
  }

  if (!videoPath || hasError) {
    return (
      <div ref={containerRef} className={cn("min-w-0 space-y-2", className)}>
        <div className="flex aspect-video w-full items-center justify-center overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-accent/80 via-card to-lime-400/15 dark:from-lime-400/10 dark:via-card dark:to-card">
          <WorkoutAnimationFigure animationKey={animationKey} size="lg" />
        </div>
        {cues.length > 0 && (
          <ul className="flex flex-wrap gap-1.5 text-[11px] text-muted-foreground">
            {cues.slice(0, 2).map((cue) => (
              <li key={cue} className="max-w-full truncate rounded-full border border-border bg-accent/60 px-2.5 py-1 font-medium dark:bg-card">
                {cue}
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  const showThumbnail = Boolean(posterPath && !posterError && !isPlaying);

  return (
    <div ref={containerRef} className={cn("min-w-0 space-y-2", className)}>
      <div className="group relative aspect-video w-full overflow-hidden rounded-3xl border border-border bg-black/90 shadow-sm">
        <video
          ref={videoRef}
          src={isVisible && userInitiatedPlay ? videoPath : undefined}
          muted
          loop
          playsInline
          preload="none"
          poster={posterPath ?? undefined}
          aria-label={`${name} exercise demonstration`}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onError={() => setHasError(true)}
          className="size-full object-cover"
        />

        {showThumbnail && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={posterPath!}
            alt={`${name} thumbnail`}
            loading="lazy"
            onError={() => setPosterError(true)}
            className="absolute inset-0 size-full object-cover"
          />
        )}

        <Button
          type="button"
          size="icon-sm"
          variant="secondary"
          onClick={toggleManualPlay}
          aria-label={isPlaying ? `Pause ${name}` : `Play ${name}`}
          className="kcalio-lime-glow absolute right-3 bottom-3 z-10 size-11 rounded-full bg-lime-400 text-emerald-950 shadow-lg hover:bg-lime-300 focus-visible:ring-lime-400"
        >
          {isPlaying ? (
            <Pause className="size-5" aria-hidden="true" />
          ) : (
            <Play className="size-5" aria-hidden="true" />
          )}
        </Button>
      </div>

      {cues.length > 0 && (
        <ul className="flex flex-wrap gap-1.5 text-[11px] text-muted-foreground">
          {cues.slice(0, 2).map((cue) => (
            <li key={cue} className="max-w-full truncate rounded-full border border-border bg-accent/60 px-2.5 py-1 font-medium dark:bg-card">
              {cue}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
