"use client";

import { Billboard, RoundedBox, useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Suspense, useRef, useState } from "react";
import * as THREE from "three";

import { assets, tokens } from "@/brand";
import { gradeName } from "@/lib/training/skills";
import type { Grade } from "@/lib/training/types";
import { BUILDING, CLASS_WINDOWS, STAFF_WINDOW, type Point } from "@/school/scene/layout";
import { palette } from "@/school/scene/palette";
import { Person } from "@/school/scene/Person";
import { Clickable, Label, Tree } from "@/school/scene/shared";

const { width: WIDTH, height: HEIGHT } = BUILDING;

function Window({
  position,
  title,
  note,
  onSelect,
}: {
  position: Point;
  title: string;
  note?: string;
  onSelect: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  return (
    <group position={position}>
      <Clickable onClick={onSelect} onHover={setHovered}>
        <RoundedBox args={[2.6, 1.75, 0.18]} radius={0.08} position={[0, 0.25, 0.05]} castShadow>
          <meshStandardMaterial color={palette.trim} roughness={0.5} />
        </RoundedBox>
        <mesh position={[0, 0.25, 0.15]}>
          <planeGeometry args={[2.3, 1.45]} />
          <meshBasicMaterial color={hovered ? palette.glassLit : palette.glass} />
        </mesh>
        {[-0.38, 0.38].map((x) => (
          <mesh key={x} position={[x, 0.25, 0.17]}>
            <boxGeometry args={[0.05, 1.45, 0.03]} />
            <meshStandardMaterial color={palette.trim} />
          </mesh>
        ))}
        <RoundedBox args={[2.8, 0.12, 0.42]} radius={0.05} position={[0, -0.68, 0.2]} castShadow>
          <meshStandardMaterial color={palette.trim} />
        </RoundedBox>
      </Clickable>
      <Label position={[0, 0.25, 0.35]} onClick={onSelect}>
        <span className="text-center">
          <span className="block text-sm font-bold">{title}</span>
          {note ? <span className="block text-xs text-ink-muted">{note}</span> : null}
        </span>
      </Label>
    </group>
  );
}

function Clock() {
  const hour = useRef<THREE.Group>(null);
  const minute = useRef<THREE.Group>(null);
  useFrame(() => {
    const now = new Date();
    const minutes = now.getMinutes() + now.getSeconds() / 60;
    if (minute.current) minute.current.rotation.z = (-minutes / 60) * Math.PI * 2;
    if (hour.current) hour.current.rotation.z = (-((now.getHours() % 12) + minutes / 60) / 12) * Math.PI * 2;
  });
  return (
    <group position={[0, 7.75, 0.44]}>
      <mesh>
        <circleGeometry args={[0.66, 48]} />
        <meshBasicMaterial color={tokens["violet-600"]} />
      </mesh>
      <mesh position={[0, 0, 0.01]}>
        <circleGeometry args={[0.56, 48]} />
        <meshBasicMaterial color={tokens.card} />
      </mesh>
      <group ref={hour} position={[0, 0, 0.02]}>
        <mesh position={[0, 0.14, 0]}>
          <planeGeometry args={[0.07, 0.32]} />
          <meshBasicMaterial color={tokens["navy-900"]} />
        </mesh>
      </group>
      <group ref={minute} position={[0, 0, 0.03]}>
        <mesh position={[0, 0.2, 0]}>
          <planeGeometry args={[0.05, 0.44]} />
          <meshBasicMaterial color={tokens["navy-900"]} />
        </mesh>
      </group>
    </group>
  );
}

/** The supplied logo on a white board, with clear space of half the symbol's height. */
function LogoSign() {
  const logo = useTexture(assets.logo);
  return (
    <group position={[0, 3.6, 0.5]}>
      <RoundedBox args={[3.9, 0.92, 0.12]} radius={0.06} castShadow>
        <meshStandardMaterial color={tokens.card} roughness={0.5} />
      </RoundedBox>
      <mesh position={[0, 0, 0.07]}>
        <planeGeometry args={[3.3, 3.3 * (192 / 1424)]} />
        <meshBasicMaterial map={logo} transparent toneMapped={false} />
      </mesh>
    </group>
  );
}

/** The guide, exactly as drawn. The artwork ends at the waist, so a hedge covers the edge. */
function Dragon() {
  const art = useTexture(assets.dragon);
  return (
    <group position={[-5.3, 0, 9.2]}>
      <Billboard position={[0, 1.35, 0]} lockX lockZ>
        <mesh>
          <planeGeometry args={[2.5, 2.5 * (753 / 1017)]} />
          <meshBasicMaterial map={art} transparent alphaTest={0.05} toneMapped={false} />
        </mesh>
      </Billboard>
      {[-1, -0.5, 0, 0.5, 1].map((x, index) => (
        <mesh key={x} position={[x * 1.1, 0.24, 0.45]} castShadow>
          <sphereGeometry args={[0.4 + (index % 2) * 0.07, 20, 16]} />
          <meshStandardMaterial color={palette.leaves[index % 2 === 0 ? 0 : 1]} roughness={0.55} />
        </mesh>
      ))}
    </group>
  );
}

function Cloud({ position, size }: { position: Point; size: number }) {
  return (
    <group position={position} scale={size}>
      {(
        [
          [0, 0, 1],
          [1.1, -0.15, 0.75],
          [-1.1, -0.2, 0.7],
          [0.4, 0.45, 0.7],
        ] as const
      ).map(([x, y, radius]) => (
        <mesh key={x} position={[x, y, 0]}>
          <sphereGeometry args={[radius, 20, 16]} />
          <meshStandardMaterial color="#ffffff" emissive="#f3ecff" emissiveIntensity={0.5} roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

const PLAYGROUND: Array<{ seed: string; position: Point; turn: number }> = [
  { seed: "playground-a", position: [3.2, 0, 5.4], turn: 2.6 },
  { seed: "playground-b", position: [4.1, 0, 5.1], turn: -2.4 },
  { seed: "playground-c", position: [-2.6, 0, 5.2], turn: 0.5 },
];

export function Building({
  animate,
  onSelectGrade,
  onStaffRoom,
}: {
  animate: boolean;
  onSelectGrade: (grade: Grade) => void;
  onStaffRoom: () => void;
}) {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[70, 64]} />
        <meshStandardMaterial color={palette.ground} roughness={1} />
      </mesh>
      <mesh position={[0, 0.012, 24]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[3.2, 48]} />
        <meshStandardMaterial color={palette.path} roughness={1} />
      </mesh>

      <RoundedBox args={[WIDTH, HEIGHT, 6]} radius={0.25} position={[0, HEIGHT / 2, -3]} castShadow receiveShadow>
        <meshStandardMaterial color={palette.wall} roughness={0.8} />
      </RoundedBox>
      <mesh position={[0, HEIGHT / 2, 0.04]}>
        <boxGeometry args={[WIDTH, 0.16, 0.16]} />
        <meshStandardMaterial color={palette.trim} />
      </mesh>
      <RoundedBox args={[WIDTH + 0.9, 0.5, 6.9]} radius={0.2} position={[0, HEIGHT + 0.15, -3]} castShadow>
        <meshStandardMaterial color={palette.roof} roughness={0.6} />
      </RoundedBox>

      {/* Clock tower and entrance */}
      <RoundedBox args={[4.2, 9.2, 2.2]} radius={0.25} position={[0, 4.5, -0.7]} castShadow receiveShadow>
        <meshStandardMaterial color={palette.wallShade} roughness={0.8} />
      </RoundedBox>
      <mesh position={[0, 10.1, -0.7]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[3.2, 2.1, 4]} />
        <meshStandardMaterial color={palette.roofDeep} roughness={0.6} />
      </mesh>
      <Clock />
      <RoundedBox args={[1.8, 1.5, 0.1]} radius={0.05} position={[0, 5.6, 0.4]}>
        <meshStandardMaterial color={palette.trim} />
      </RoundedBox>
      <mesh position={[0, 5.6, 0.46]}>
        <planeGeometry args={[1.5, 1.2]} />
        <meshBasicMaterial color={palette.glass} />
      </mesh>
      {[-0.64, 0.64].map((x) => (
        <RoundedBox key={x} args={[1.22, 2.6, 0.12]} radius={0.05} position={[x, 1.4, 0.44]}>
          <meshStandardMaterial color={palette.roofDeep} roughness={0.5} />
        </RoundedBox>
      ))}
      {[-0.16, 0.16].map((x) => (
        <mesh key={x} position={[x, 1.35, 0.55]}>
          <sphereGeometry args={[0.06, 12, 10]} />
          <meshStandardMaterial color={palette.glassLit} metalness={0.4} roughness={0.3} />
        </mesh>
      ))}
      <RoundedBox args={[4, 0.2, 1.5]} radius={0.06} position={[0, 0.1, 1.1]} receiveShadow castShadow>
        <meshStandardMaterial color={palette.trim} />
      </RoundedBox>

      {CLASS_WINDOWS.map(({ grade, spot }) => (
        <Window key={grade} position={spot} title={gradeName(grade)} onSelect={() => onSelectGrade(grade)} />
      ))}
      <Window position={STAFF_WINDOW} title="Staff Room" note="Teachers only" onSelect={onStaffRoom} />

      <Suspense fallback={null}>
        <LogoSign />
        <Dragon />
      </Suspense>
      <Tree position={[-10.8, 0, 1.5]} size={1.5} tone={1} />
      <Tree position={[10.8, 0, 1.2]} size={1.6} />
      <Tree position={[-13.6, 0, -3]} size={2} />
      <Tree position={[13.8, 0, -3]} size={1.9} tone={2} />
      <Tree position={[-17, 0, 2]} size={1.5} tone={2} />
      <Tree position={[17, 0, 3]} size={1.4} tone={1} />
      <Cloud position={[-13, 12.5, -14]} size={1.5} />
      <Cloud position={[12, 13.6, -16]} size={1.8} />
      <Cloud position={[-20, 8, -20]} size={1.9} />
      <Cloud position={[21, 8.5, -20]} size={1.6} />
      {PLAYGROUND.map(({ seed, position, turn }) => (
        <group key={seed} position={position} rotation={[0, turn, 0]}>
          <Person seed={seed} animate={animate} />
        </group>
      ))}
    </group>
  );
}
