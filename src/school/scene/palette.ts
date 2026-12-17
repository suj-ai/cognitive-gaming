import { tokens } from "@/brand/tokens";

/**
 * Scenery colours. Tokens where the design system has one; the rest are sampled
 * from its storybook artwork (`scene-world.jpg`), which the tokens do not cover.
 */
export const palette = {
  sky: "#e9e0ff",
  ground: "#cbbcf5",
  path: "#f1eaff",
  trunk: "#9c86d6",
  leaves: ["#b9a6f2", "#e3bfee", "#a9c8f7"],
  wall: "#f4eeff",
  wallShade: "#e4d9fb",
  trim: tokens.card,
  roof: tokens["violet-500"],
  roofDeep: tokens["violet-600"],
  door: tokens["navy-900"],
  glass: tokens["info-tint"],
  glassLit: tokens["attention-tint"],
  floor: "#dfd2f7",
  desk: tokens.card,
  metal: "#a99bd0",
  chair: tokens["violet-300"],
  book: tokens["chart-2"],
  board: tokens["navy-900"],
  ink: tokens.ink,
  skin: ["#f7d7c2", "#f4c58a", "#d8a06e", "#b7794e", "#8a5a3b", "#5d3a24"],
  hair: ["#151515", "#3e2723", "#5b3a29", "#2b2238"],
  shirts: ["#8fb8f6", "#f2a9c4", "#9ad7c9", "#f6c177", "#b59cf3", "#e98f7a"],
  trousers: ["#3b3658", "#4c5a86", "#5b4a6e"],
} as const;
