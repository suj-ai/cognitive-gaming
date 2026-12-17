"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

import { palette } from "@/school/scene/palette";

function hash(text: string): number {
  let value = 2166136261;
  for (const char of text) value = Math.imul(value ^ char.charCodeAt(0), 16777619);
  return value >>> 0;
}

/** The same person for the same seed, every time. */
function lookFor(seed: string) {
  const value = hash(seed);
  const pick = <T,>(items: readonly T[], shift: number) => items[(value >>> shift) % items.length];
  return {
    skin: pick(palette.skin, 0),
    hair: pick(palette.hair, 5),
    shirt: pick(palette.shirts, 10),
    trousers: pick(palette.trousers, 15),
    bun: (value >>> 20) % 2 === 0,
    phase: value % 7,
  };
}

/** A simple figure. Faces negative z. */
export function Person({
  seed,
  shirt,
  seated = false,
  highlighted = false,
  waving = false,
  animate,
}: {
  seed: string;
  shirt?: string;
  seated?: boolean;
  highlighted?: boolean;
  waving?: boolean;
  animate: boolean;
}) {
  const look = useMemo(() => lookFor(seed), [seed]);
  const upper = useRef<THREE.Group>(null);
  const arm = useRef<THREE.Mesh>(null);
  const hip = seated ? 0.5 : 0.82;
  const top = shirt ?? look.shirt;

  useFrame(({ clock }) => {
    if (!animate) return;
    const time = clock.elapsedTime + look.phase;
    if (upper.current) {
      upper.current.position.y = hip + Math.sin(time * 1.6) * 0.012;
      upper.current.rotation.y = Math.sin(time * 0.5) * 0.12;
    }
    if (arm.current && waving) arm.current.rotation.z = -0.15 + Math.sin(time * 6) * 0.3;
  });

  return (
    <group>
      <group ref={upper} position={[0, hip, 0]}>
        <mesh position={[0, 0.27, 0]} castShadow>
          <capsuleGeometry args={[0.18, 0.26, 6, 16]} />
          <meshStandardMaterial
            color={top}
            roughness={0.7}
            emissive={top}
            emissiveIntensity={highlighted ? 0.35 : 0}
          />
        </mesh>
        {[-1, 1].map((side) => {
          const raised = side === 1 && waving;
          return (
            <mesh
              key={side}
              ref={side === 1 ? arm : undefined}
              position={[side * 0.23, raised ? 0.66 : seated ? 0.29 : 0.22, seated && !raised ? -0.16 : 0]}
              rotation={[seated && !raised ? 1.15 : 0, 0, raised ? -0.15 : side * 0.12]}
              castShadow
            >
              <capsuleGeometry args={[0.055, 0.34, 4, 10]} />
              <meshStandardMaterial color={top} roughness={0.7} />
            </mesh>
          );
        })}
        <mesh position={[0, 0.76, 0]} castShadow>
          <sphereGeometry args={[0.21, 24, 18]} />
          <meshStandardMaterial color={look.skin} roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.81, 0.03]} rotation={[0.35, 0, 0]} castShadow>
          <sphereGeometry args={[0.226, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
          <meshStandardMaterial color={look.hair} roughness={0.9} />
        </mesh>
        {look.bun ? (
          <mesh position={[0, 0.98, 0.15]}>
            <sphereGeometry args={[0.09, 14, 12]} />
            <meshStandardMaterial color={look.hair} roughness={0.9} />
          </mesh>
        ) : null}
        {[-0.075, 0.075].map((x) => (
          <mesh key={x} position={[x, 0.765, -0.196]}>
            <sphereGeometry args={[0.026, 10, 10]} />
            <meshBasicMaterial color={palette.ink} />
          </mesh>
        ))}
        <mesh position={[0, 0.69, -0.194]} rotation={[0.25, 0, Math.PI]}>
          <torusGeometry args={[0.045, 0.009, 6, 14, Math.PI]} />
          <meshBasicMaterial color="#7f3b2f" />
        </mesh>
      </group>
      {[-0.09, 0.09].map((x) => (
        <mesh
          key={x}
          position={seated ? [x, 0.5, -0.2] : [x, 0.42, 0]}
          rotation={[seated ? Math.PI / 2 : 0, 0, 0]}
          castShadow={!seated}
        >
          <capsuleGeometry args={[0.078, seated ? 0.3 : 0.66, 4, 10]} />
          <meshStandardMaterial color={look.trousers} roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
}
