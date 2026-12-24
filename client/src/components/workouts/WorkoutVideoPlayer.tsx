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
  const [isPlaying, setIsPlaying] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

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

    if (isVisible && !reducedMotion) {
      void video.play().catch(() => undefined);
    } else {
      video.pause();
    }
  }, [isVisible, reducedMotion, videoPath]);

  function toggleManualPlay() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      void video.play().then(() => setIsPlaying(true)).catch(() => undefined);
    } else {
      video.pause();
      setIsPlaying(false);
    }
  }

  if (!videoPath || hasError) {
    return (
      <div ref={containerRef} className={cn("space-y-2", className)}>
        <WorkoutAnimationFigure animationKey={animationKey} size="sm" />
        {cues.length > 0 && (
          <ul className="space-y-0.5 text-[11px] text-muted-foreground">
            {cues.slice(0, 2).map((cue) => (
              <li key={cue} className="truncate">
                • {cue}
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  return (
    <div ref={containerRef} className={cn("space-y-2", className)}>
      <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-border/60 bg-black/90">
        <video
          ref={videoRef}
          src={isVisible ? videoPath : undefined}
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

        {reducedMotion && (
          <Button
            type="button"
            size="xs"
            variant="secondary"
            onClick={toggleManualPlay}
            aria-label={isPlaying ? `Pause ${name}` : `Play ${name}`}
            className="absolute right-2 bottom-2 gap-1 opacity-90"
          >
            {isPlaying ? (
              <Pause className="size-3" aria-hidden="true" />
            ) : (
              <Play className="size-3" aria-hidden="true" />
            )}
            {isPlaying ? "Pause" : "Play"}
          </Button>
        )}
      </div>

      {cues.length > 0 && (
        <ul className="space-y-0.5 text-[11px] text-muted-foreground">
          {cues.slice(0, 2).map((cue) => (
            <li key={cue} className="truncate">
              • {cue}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
