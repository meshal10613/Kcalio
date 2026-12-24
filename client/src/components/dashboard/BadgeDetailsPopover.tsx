"use client";

import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { motion } from "motion/react";

export interface BadgePopoverAnchor {
  rect: {
    top: number;
    bottom: number;
    left: number;
    width: number;
  };
  placeBelow: boolean;
}

export function computeBadgePopoverAnchor(el: HTMLElement): BadgePopoverAnchor {
  const r = el.getBoundingClientRect();
  return {
    rect: {
      top: r.top,
      bottom: r.bottom,
      left: r.left,
      width: r.width,
    },
    placeBelow: r.top < 220,
  };
}

export function BadgeDetailsPopover({
  anchor,
  width = 224,
  children,
}: {
  anchor: BadgePopoverAnchor | null;
  width?: number;
  children: ReactNode;
}) {
  if (!anchor || typeof document === "undefined") return null;

  const vw = window.innerWidth;
  const centerX = anchor.rect.left + anchor.rect.width / 2;
  const clampedLeft = Math.min(
    Math.max(8, centerX - width / 2),
    Math.max(8, vw - width - 8)
  );
  const top = anchor.placeBelow ? anchor.rect.bottom + 8 : anchor.rect.top - 8;

  return createPortal(
    <div
      style={{
        position: "fixed",
        top,
        left: clampedLeft,
        width,
        transform: anchor.placeBelow ? undefined : "translateY(-100%)",
        zIndex: 9999,
      }}
      className="pointer-events-none"
    >
      <motion.div
        initial={{ opacity: 0, y: anchor.placeBelow ? -4 : 4, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: anchor.placeBelow ? -4 : 4, scale: 0.96 }}
        transition={{ duration: 0.14, ease: "easeOut" }}
        className="w-full rounded-md border border-border bg-popover p-3 text-left text-popover-foreground shadow-xl"
      >
        {children}
      </motion.div>
    </div>,
    document.body
  );
}
