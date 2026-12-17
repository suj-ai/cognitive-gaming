"use client";

import { Mission } from "@/games/mission/Mission";
import type { GameProps } from "@/games/types";

export default function ShapeDock(props: GameProps) {
  return <Mission kind="dock" {...props} />;
}
