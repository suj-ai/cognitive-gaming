"use client";

import { useEffect, useEffectEvent, useState, type RefObject } from "react";

import { nextFrame, type HandFrame } from "@/games/hand/gesture";

/** Served from our own site. The camera picture is read in the browser and never sent anywhere. */
const WASM = "/vision/wasm";
const MODEL = "/vision/hand_landmarker.task";
/** A short gap, such as motion blur, does not count as a lost hand. */
const LOST_MS = 350;

export type HandStatus = "off" | "starting" | "searching" | "tracking" | "blocked" | "no-camera" | "failed";

const problem = (error: unknown): HandStatus => {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") return "blocked";
  if (name === "NotFoundError" || name === "OverconstrainedError" || name === "NotReadableError") return "no-camera";
  console.warn("[hand] Hand control did not start", error);
  return "failed";
};

async function loadTracker() {
  const { FilesetResolver, HandLandmarker } = await import("@mediapipe/tasks-vision");
  const files = await FilesetResolver.forVisionTasks(WASM);
  const create = (delegate: "GPU" | "CPU") =>
    HandLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: MODEL, delegate },
      runningMode: "VIDEO",
      numHands: 1,
    });
  // Some school laptops have no usable graphics chip.
  return create("GPU").catch(() => create("CPU"));
}

/**
 * Follows one hand with the camera while `on`. Calls `onFrame` for each picture, with
 * null once the hand is gone. The camera stops as soon as `on` is false.
 */
export function useHand(on: boolean, videoRef: RefObject<HTMLVideoElement | null>, onFrame: (frame: HandFrame | null) => void): HandStatus {
  const [state, setState] = useState<HandStatus>("starting");
  const send = useEffectEvent(onFrame);

  useEffect(() => {
    const element = videoRef.current;
    if (!on || !element) return;
    let live = true;
    let stream: MediaStream | null = null;
    let tracker: Awaited<ReturnType<typeof loadTracker>> | null = null;
    let next = 0;
    let frame: HandFrame | null = null;
    let seenAt = 0;
    let pictureAt = -1;

    const look = () => {
      if (!live || !tracker) return;
      next = requestAnimationFrame(look);
      if (element.readyState < 2 || element.currentTime === pictureAt) return;
      pictureAt = element.currentTime;
      const now = performance.now();
      const points = tracker.detectForVideo(element, now).landmarks[0];
      if (points) {
        frame = nextFrame(points, frame, element.videoWidth / element.videoHeight);
        seenAt = now;
        setState("tracking");
        send(frame);
      } else if (frame && now - seenAt > LOST_MS) {
        frame = null;
        setState("searching");
        send(null);
      }
    };

    const start = async () => {
      setState("starting");
      if (!navigator.mediaDevices?.getUserMedia) return setState("no-camera");
      try {
        // The camera first: asking for permission is what the student is waiting for.
        const opened = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" },
          audio: false,
        });
        if (!live) return opened.getTracks().forEach((track) => track.stop());
        stream = opened;
        element.srcObject = opened;
        await element.play();
        const loaded = await loadTracker();
        if (!live) return loaded.close();
        tracker = loaded;
        setState("searching");
        look();
      } catch (error) {
        stream?.getTracks().forEach((track) => track.stop());
        if (live) setState(problem(error));
      }
    };
    void start();

    return () => {
      live = false;
      cancelAnimationFrame(next);
      stream?.getTracks().forEach((track) => track.stop());
      element.srcObject = null;
      tracker?.close();
    };
  }, [on, videoRef]);

  return on ? state : "off";
}
