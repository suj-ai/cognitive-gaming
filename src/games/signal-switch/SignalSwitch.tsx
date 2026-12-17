"use client";

import { Mission } from "@/games/mission/Mission";
import type { GameProps } from "@/games/types";

export default function SignalSwitch(props: GameProps) {
  return <Mission kind="signal" {...props} />;
}
