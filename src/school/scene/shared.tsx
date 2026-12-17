"use client";

import { Html } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import * as THREE from "three";

import type { Point } from "@/school/scene/layout";
import { palette } from "@/school/scene/palette";

const setCursor = (cursor: string) => {
  document.body.style.cursor = cursor;
};

/** Click and hover handling for anything in the scene. Dragging the camera is not a click. */
export function Clickable({
  onClick,
  onHover,
  children,
}: {
  onClick?: () => void;
  onHover?: (hovered: boolean) => void;
  children: ReactNode;
}) {
  useEffect(() => () => setCursor("auto"), []);
  if (!onClick) return <group>{children}</group>;
  return (
    <group
      onClick={(event) => {
        event.stopPropagation();
        if (event.delta < 6) onClick();
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        setCursor("pointer");
        onHover?.(true);
      }}
      onPointerOut={() => {
        setCursor("auto");
        onHover?.(false);
      }}
    >
      {children}
    </group>
  );
}

function useScenePortal() {
  // Html remounts when its parent element changes, which happens while the canvas
  // starts and can lose a label. Naming the parent keeps it the same throughout.
  const canvas = useThree((state) => state.gl.domElement);
  return useMemo(() => ({ current: canvas.parentElement as HTMLElement }), [canvas]);
}

/**
 * A real button pinned to a point in the scene. The 3D shapes also take clicks, but
 * these are what keyboards and screen readers use.
 */
export function Label({
  position,
  onClick,
  pressed,
  children,
}: {
  position: Point;
  onClick?: () => void;
  pressed?: boolean;
  children: ReactNode;
}) {
  const portal = useScenePortal();
  return (
    <Html portal={portal} position={position} center zIndexRange={[20, 0]}>
      <button
        type="button"
        onClick={onClick}
        disabled={!onClick}
        aria-pressed={pressed}
        className={`flex min-h-11 items-center gap-2 whitespace-nowrap rounded-pill px-4 py-1.5 font-sans shadow-float focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-violet-300 ${
          pressed ? "bg-violet-600 text-on-violet" : "bg-card text-ink enabled:hover:bg-violet-100"
        }`}
      >
        {children}
      </button>
    </Html>
  );
}

/** Words above someone's head. The chat itself reads them out, so this is only for looking at. */
export function SpeechBubble({ position, name, text }: { position: Point; name: string; text: string }) {
  const portal = useScenePortal();
  return (
    <Html portal={portal} position={position} zIndexRange={[25, 21]} style={{ pointerEvents: "none" }}>
      <div
        aria-hidden
        className="w-max max-w-52 -translate-x-1/2 -translate-y-full rounded-md bg-card px-4 py-2 font-sans text-sm text-ink shadow-float"
      >
        <span className="block text-xs font-semibold text-violet-600">{name}</span>
        <span className="line-clamp-3 break-words">{text}</span>
      </div>
    </Html>
  );
}

export type TextRow = { text: string; size: number; color: string; y: number; weight?: 400 | 600 | 700 | 800 };

/** Draws text to a texture in Poppins. It redraws once the font has loaded. */
export function useTextTexture(width: number, height: number, background: string, rows: TextRow[]) {
  const [fontReady, setFontReady] = useState(false);
  useEffect(() => {
    let live = true;
    Promise.all([400, 600, 700, 800].map((weight) => document.fonts.load(`${weight} 48px Poppins`)))
      .then(() => live && setFontReady(true))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  const key = JSON.stringify(rows);
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (context) {
      context.fillStyle = background;
      context.fillRect(0, 0, width, height);
      context.textAlign = "center";
      for (const row of JSON.parse(key) as TextRow[]) {
        context.fillStyle = row.color;
        context.font = `${row.weight ?? 600} ${row.size}px ${fontReady ? "Poppins" : "system-ui"}, sans-serif`;
        context.fillText(row.text, width / 2, row.y, width - 80);
      }
    }
    const result = new THREE.CanvasTexture(canvas);
    result.colorSpace = THREE.SRGBColorSpace;
    result.anisotropy = 4;
    return result;
  }, [background, fontReady, height, key, width]);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

/** A soft storybook tree. Tone picks one of the three leaf colours. */
export function Tree({ position, size = 1, tone = 0 }: { position: Point; size?: number; tone?: 0 | 1 | 2 }) {
  return (
    <group position={position} scale={size}>
      <mesh position={[0, 0.7, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.17, 1.4, 10]} />
        <meshStandardMaterial color={palette.trunk} />
      </mesh>
      {(
        [
          [0, 2.1, 0, 0.95],
          [0.55, 1.7, 0.2, 0.62],
          [-0.55, 1.75, -0.1, 0.68],
        ] as const
      ).map(([x, y, z, radius]) => (
        <mesh key={x} position={[x, y, z]} castShadow>
          <sphereGeometry args={[radius, 24, 18]} />
          <meshStandardMaterial color={palette.leaves[tone]} roughness={0.55} />
        </mesh>
      ))}
    </group>
  );
}
