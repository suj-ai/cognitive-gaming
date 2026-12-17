"use client";

import { useCallback, useState, useSyncExternalStore } from "react";

export type SchoolView = "scene" | "list";

const STORAGE_KEY = "ur-cognitive.view.v1";
/** Below this width the list is easier to use than the 3D school. */
const MIN_SCENE_WIDTH = 700;
const MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function canUseWebGL(): boolean {
  try {
    const context = document.createElement("canvas").getContext("webgl2");
    // Browsers limit live contexts, so release this one straight away.
    context?.getExtension("WEBGL_lose_context")?.loseContext();
    return context !== null;
  } catch {
    return false;
  }
}

let detected: SchoolView | null = null;

function detectView(): SchoolView {
  if (detected) return detected;
  let stored: string | null = null;
  try {
    stored = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    // Storage can be blocked. Fall back to detection.
  }
  if (stored === "list" || !canUseWebGL()) detected = "list";
  else if (stored === "scene") detected = "scene";
  else detected = window.innerWidth >= MIN_SCENE_WIDTH ? "scene" : "list";
  return detected;
}

const never = () => () => {};

/** Null on the server, before the browser's abilities are known. */
export function useSchoolView() {
  const initial = useSyncExternalStore(never, detectView, () => null);
  const [chosen, setChosen] = useState<SchoolView | null>(null);

  const choose = useCallback((view: SchoolView) => {
    setChosen(view);
    detected = view;
    try {
      window.localStorage.setItem(STORAGE_KEY, view);
    } catch {
      // The choice still applies until the page closes.
    }
  }, []);

  /** Switches without remembering, for when the 3D scene fails. */
  const fallBackToList = useCallback(() => setChosen("list"), []);

  return { view: chosen ?? initial, choose, fallBackToList };
}

const watchMotion = (notify: () => void) => {
  const query = window.matchMedia(MOTION_QUERY);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};

export const useReducedMotion = () =>
  useSyncExternalStore(
    watchMotion,
    () => window.matchMedia(MOTION_QUERY).matches,
    () => false,
  );
