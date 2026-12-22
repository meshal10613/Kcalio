"use client";

import { useEffect, useRef, useState } from "react";

interface AnimatedCounterProps {
  value: number;
  duration?: number;
  suffix?: string;
  className?: string;
}

export function AnimatedCounter({
  value,
  duration = 550,
  suffix = "",
  className,
}: AnimatedCounterProps) {
  const target = Math.round(value);
  const [displayValue, setDisplayValue] = useState(target);
  const prevValueRef = useRef(target);

  useEffect(() => {
    const startVal = prevValueRef.current;
    prevValueRef.current = target;

    if (startVal === target) {
      return;
    }

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion || duration <= 0) {
      const id = requestAnimationFrame(() => setDisplayValue(target));
      return () => cancelAnimationFrame(id);
    }

    let rafId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = Math.round(startVal + (target - startVal) * eased);
      setDisplayValue(next);
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [target, duration]);

  return (
    <span className={className}>
      {displayValue.toLocaleString("en-US")}
      {suffix}
    </span>
  );
}
