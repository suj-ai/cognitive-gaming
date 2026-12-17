"use client";

import { CameraControls } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { useEffect, useRef, type ComponentProps } from "react";
import * as THREE from "three";

import type { Grade } from "@/lib/training/types";
import { Building } from "@/school/scene/Building";
import { Classroom } from "@/school/scene/Classroom";
import type { Point } from "@/school/scene/layout";
import { palette } from "@/school/scene/palette";

type View = "school" | "class" | "board";

const VIEWS: Record<View, { eye: Point; target: Point }> = {
  school: { eye: [0, 5.6, 23], target: [0, 5.4, 0] },
  /** From the front, so students' faces and names are visible. */
  class: { eye: [0, 6.4, -10.5], target: [0, 0.6, 1.6] },
  /** From behind the desks, facing the board and the coaches. */
  board: { eye: [0, 3.5, 5.6], target: [0, 1.75, -6] },
};

/** A point on the line from the target through the eye. 1 is the eye itself. */
const along = ({ eye, target }: (typeof VIEWS)[View], amount: number): Point => [
  target[0] + (eye[0] - target[0]) * amount,
  target[1] + (eye[1] - target[1]) * amount,
  target[2] + (eye[2] - target[2]) * amount,
];

function CameraRig({ view, panelOpen, reducedMotion }: { view: View; panelOpen: boolean; reducedMotion: boolean }) {
  const controls = useRef<CameraControls>(null);
  const aspect = useThree((state) => state.size.width / Math.max(1, state.size.height));
  const previous = useRef<View | null>(null);

  useEffect(() => {
    const camera = controls.current;
    if (!camera) return;
    const place = VIEWS[view];
    // Step back on narrow screens so everything stays in frame.
    const stretch = Math.min(2.4, Math.max(1, 1.5 / aspect));
    const last = previous.current;
    if (last !== view && (last === "school" || view === "school")) {
      // Outside and inside are separate places, so start a little way off and glide in.
      void camera.setLookAt(...along(place, stretch * 1.3), ...place.target, false);
    }
    void camera.setLookAt(...along(place, stretch), ...place.target, last !== null && !reducedMotion);
    previous.current = view;
  }, [aspect, reducedMotion, view]);

  // A panel covers the right side on wide screens, so slide the room left.
  const shift = panelOpen && aspect > 1.2 ? 2.9 : 0;
  useEffect(() => {
    void controls.current?.setFocalOffset(shift, 0, shift ? 3.2 : 0, !reducedMotion);
  }, [reducedMotion, shift]);

  return (
    <CameraControls
      ref={controls}
      makeDefault
      minDistance={5}
      maxDistance={56}
      minPolarAngle={0.5}
      maxPolarAngle={1.55}
      truckSpeed={0}
      smoothTime={0.55}
    />
  );
}

export type SchoolSceneProps = {
  /** Null shows the school from outside. */
  classroom: Omit<ComponentProps<typeof Classroom>, "animate"> | null;
  facingClass: boolean;
  /** Something covers the right side, so the room moves left. */
  panelOpen: boolean;
  /** Stops drawing, so games that measure reaction time get the whole machine. */
  paused: boolean;
  reducedMotion: boolean;
  onSelectGrade: (grade: Grade) => void;
  onStaffRoom: () => void;
};

export default function SchoolScene({
  classroom,
  facingClass,
  panelOpen,
  paused,
  reducedMotion,
  onSelectGrade,
  onStaffRoom,
}: SchoolSceneProps) {
  const animate = !reducedMotion;
  const view = !classroom ? "school" : facingClass ? "class" : "board";
  return (
    <Canvas
      // No tone mapping, so brand colours look the same here as in the rest of the app.
      flat
      dpr={[1, 1.5]}
      shadows={{ type: THREE.PCFShadowMap }}
      frameloop={paused ? "never" : "always"}
      camera={{ fov: 50, near: 0.1, far: 140, position: VIEWS.school.eye }}
    >
      <color attach="background" args={[palette.sky]} />
      <fog attach="fog" args={[palette.sky, 44, 92]} />
      <hemisphereLight args={["#ffffff", "#c9b8f5", 2.2]} />
      <directionalLight
        position={[6, 11, 9]}
        intensity={1.35}
        color="#fff4fb"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-bias={-0.0006}
        shadow-normalBias={0.03}
      />
      <CameraRig view={view} panelOpen={panelOpen} reducedMotion={reducedMotion} />
      {classroom ? (
        <Classroom {...classroom} animate={animate} />
      ) : (
        <Building animate={animate} onSelectGrade={onSelectGrade} onStaffRoom={onStaffRoom} />
      )}
    </Canvas>
  );
}
