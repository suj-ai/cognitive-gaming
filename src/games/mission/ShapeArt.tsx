"use client";

import { useId } from "react";

import { tokens } from "@/brand";
import { describe, type Color, type Item, type Pattern, type Shape } from "@/games/mission/rules";

const FILL: Record<Color, string> = {
  violet: tokens["violet-400"],
  orange: tokens["chart-3"],
  teal: tokens["chart-2"],
  navy: tokens["navy-900"],
};

const PATHS: Record<Shape, string> = {
  circle: "M50 8a42 42 0 1 1 0 84 42 42 0 0 1 0-84z",
  square: "M20 12h60a8 8 0 0 1 8 8v60a8 8 0 0 1-8 8H20a8 8 0 0 1-8-8V20a8 8 0 0 1 8-8z",
  triangle: "M50 10 92 84a4 4 0 0 1-3 6H11a4 4 0 0 1-3-6z",
  star: "m50 5 13.5 29 31.5 4-23 22 6 32-28-15.500-28 15.500 6-32-23-22 31.500-4z",
  hexagon: "M27 12h46l22 38-22 38H27L5 50z",
  diamond: "M50 4 88 50 50 96 12 50z",
};

/** The shape itself. Patterns are cut out in white, so they show on every colour. */
function Art({ shape, fill, pattern }: { shape: Shape; fill: string; pattern: Pattern }) {
  const id = useId();
  return (
    <>
      {pattern === "plain" ? null : (
        <defs>
          <pattern id={id} width="18" height="18" patternUnits="userSpaceOnUse" patternTransform={pattern === "striped" ? "rotate(45)" : undefined}>
            {pattern === "striped" ? (
              <rect width="8" height="18" fill={tokens.card} />
            ) : (
              <circle cx="9" cy="9" r="4.500" fill={tokens.card} />
            )}
          </pattern>
        </defs>
      )}
      <path d={PATHS[shape]} fill={fill} />
      {pattern === "plain" ? null : <path d={PATHS[shape]} fill={`url(#${id})`} />}
      <path d={PATHS[shape]} fill="none" stroke={fill} strokeWidth="5" strokeLinejoin="round" />
    </>
  );
}

export function ShapeArt({ item, className = "" }: { item: Item; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" role="img" aria-label={describe(item)} className={className}>
      <Art shape={item.shape} fill={FILL[item.color]} pattern={item.pattern} />
    </svg>
  );
}

/** What a dock takes: an empty outline for a shape, or a blot of colour. */
export function DockArt({ value, className = "" }: { value: string; className?: string }) {
  const color = FILL[value as Color];
  return (
    <svg viewBox="0 0 100 100" aria-hidden className={className}>
      {color ? (
        <rect x="8" y="22" width="84" height="56" rx="28" fill={color} />
      ) : (
        <path d={PATHS[value as Shape]} fill={tokens.card} stroke={tokens["ink-muted"]} strokeWidth="6" strokeDasharray="12 8" strokeLinejoin="round" />
      )}
    </svg>
  );
}

/** Grey shapes that get in the way. */
export function ClutterArt({ shape, className = "" }: { shape: Shape; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden className={className}>
      <path d={PATHS[shape]} fill={tokens["disc-charcoal"]} />
    </svg>
  );
}
