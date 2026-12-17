"use client";

import { RoundedBox, useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Suspense, useLayoutEffect, useRef } from "react";
import * as THREE from "three";

import { assets, tokens } from "@/brand";
import { SKILLS, type Skill } from "@/lib/training/skills";
import type { Seat, SkillId } from "@/lib/training/types";
import { COACH_SPOTS, ROOM, SEATS, type Point } from "@/school/scene/layout";
import { palette } from "@/school/scene/palette";
import { Person } from "@/school/scene/Person";
import { Clickable, Label, SpeechBubble, Tree, useTextTexture } from "@/school/scene/shared";

export type BoardText = { title: string; lines: string[] };

const dummy = new THREE.Object3D();

/** One box repeated at every seat, drawn in a single call. */
function SeatBoxes({ size, offsets, color }: { size: Point; offsets: Point[]; color: string }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    let index = 0;
    for (const seat of SEATS) {
      for (const offset of offsets) {
        dummy.position.set(seat[0] + offset[0], offset[1], seat[2] + offset[2]);
        dummy.updateMatrix();
        mesh.setMatrixAt(index, dummy.matrix);
        index += 1;
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [offsets]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, SEATS.length * offsets.length]} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={0.6} />
    </instancedMesh>
  );
}

const FURNITURE: Array<{ size: Point; offsets: Point[]; color: string }> = [
  { size: [1.4, 0.08, 0.64], offsets: [[0, 0.74, 0]], color: palette.desk },
  { size: [0.06, 0.72, 0.5], offsets: [[-0.62, 0.36, 0], [0.62, 0.36, 0]], color: palette.metal },
  { size: [0.3, 0.05, 0.22], offsets: [[-0.38, 0.805, 0.02]], color: palette.book },
  { size: [0.5, 0.06, 0.48], offsets: [[0, 0.44, 0.68]], color: palette.chair },
  { size: [0.5, 0.44, 0.06], offsets: [[0, 0.76, 0.93]], color: palette.chair },
  { size: [0.05, 0.42, 0.42], offsets: [[-0.2, 0.21, 0.68], [0.2, 0.21, 0.68]], color: palette.metal },
];

const BOOK_COLORS = [tokens["chart-1"], tokens["chart-2"], tokens["chart-3"], tokens["chart-4"]];

function Bookcase({ position }: { position: Point }) {
  return (
    <group position={position}>
      <mesh position={[0, 1.1, 0]} castShadow>
        <boxGeometry args={[1.5, 2.2, 0.4]} />
        <meshStandardMaterial color={palette.trim} roughness={0.7} />
      </mesh>
      {[0.45, 1.1, 1.75].map((y, shelf) => (
        <group key={y} position={[0, y, -0.14]}>
          <mesh>
            <boxGeometry args={[1.34, 0.54, 0.2]} />
            <meshStandardMaterial color={palette.wallShade} />
          </mesh>
          {Array.from({ length: 8 }, (_, index) => (
            <mesh key={index} position={[-0.54 + index * 0.14, -0.04 - (index % 3) * 0.03, -0.06]}>
              <boxGeometry args={[0.1, 0.42 - (index % 3) * 0.06, 0.18]} />
              <meshStandardMaterial color={BOOK_COLORS[(index + shelf) % BOOK_COLORS.length]} roughness={0.7} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/** Walls face inwards only, so the camera can look in from outside the room. */
function Walls() {
  const { halfWidth, front, back, height } = ROOM;
  const depth = back - front;
  const middle = (front + back) / 2;
  return (
    <group>
      <mesh position={[0, 0, middle]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[halfWidth * 2, depth]} />
        <meshStandardMaterial color={palette.floor} roughness={0.9} />
      </mesh>
      <mesh position={[0, height, middle]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[halfWidth * 2, depth]} />
        <meshBasicMaterial color={tokens["wash-end"]} />
      </mesh>
      {[-4.5, 0, 4.5].map((x) => (
        <mesh key={x} position={[x, height - 0.02, middle - 2]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1, 7]} />
          <meshBasicMaterial color={tokens.card} toneMapped={false} />
        </mesh>
      ))}
      <mesh position={[0, height / 2, front]}>
        <planeGeometry args={[halfWidth * 2, height]} />
        <meshStandardMaterial color={palette.wall} roughness={1} />
      </mesh>
      <mesh position={[0, height / 2, back]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[halfWidth * 2, height]} />
        <meshStandardMaterial color={palette.wall} roughness={1} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * halfWidth, 0, 0]} rotation={[0, (-side * Math.PI) / 2, 0]}>
          <mesh position={[side * middle, height / 2, 0]}>
            <planeGeometry args={[depth, height]} />
            <meshStandardMaterial color={palette.wallShade} roughness={1} />
          </mesh>
          {[-3.6, 0.6, 4.8].map((z) => (
            <group key={z} position={[side * z, 2.7, 0.02]}>
              <mesh>
                <planeGeometry args={[2.9, 2.2]} />
                <meshStandardMaterial color={palette.trim} />
              </mesh>
              <mesh position={[0, 0, 0.01]}>
                <planeGeometry args={[2.6, 1.9]} />
                <meshBasicMaterial color={palette.glass} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
      {[-7.4, -5.7, 5.7, 7.4].map((x) => (
        <Bookcase key={x} position={[x, 0, back - 0.25]} />
      ))}
      <Tree position={[-8.3, 0, -6.1]} size={0.62} tone={1} />
      <Tree position={[8.3, 0, -6.1]} size={0.62} tone={2} />
    </group>
  );
}

function Board({ board }: { board: BoardText }) {
  const texture = useTextTexture(1500, 480, palette.board, [
    { text: board.title, size: 92, weight: 700, color: tokens.card, y: 165 },
    ...board.lines.map((text, index) => ({
      text,
      size: 50,
      weight: 400 as const,
      color: tokens["violet-100"],
      y: 280 + index * 82,
    })),
  ]);
  return (
    <group position={[0, 2.95, ROOM.front + 0.04]}>
      {/* One-sided, like the walls: the camera looks through it to see the class. */}
      <mesh>
        <planeGeometry args={[8.3, 2.9]} />
        <meshStandardMaterial color={palette.trim} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0, 0.06]}>
        <planeGeometry args={[7.9, 2.53]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** What the class is right now. */
function ClassPoster({ title, online }: { title: string; online: number }) {
  const texture = useTextTexture(640, 700, tokens["violet-100"], [
    { text: title, size: 60, weight: 700, color: tokens["navy-900"], y: 150 },
    { text: String(online), size: 210, weight: 800, color: tokens["violet-600"], y: 410 },
    { text: online === 1 ? "student here now" : "students here now", size: 46, weight: 400, color: tokens["ink-secondary"], y: 540 },
  ]);
  return (
    <mesh position={[6.6, 3, ROOM.front + 0.05]}>
      <planeGeometry args={[2.4, 2.62]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
}

function SpacePoster() {
  const art = useTexture(assets["space-cogni"]);
  return (
    <group position={[-6.6, 3, ROOM.front + 0.05]}>
      <mesh>
        <planeGeometry args={[2.9, 1.82]} />
        <meshBasicMaterial color={palette.trim} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, 0.01]}>
        <planeGeometry args={[2.7, 2.7 * (268 / 463)]} />
        <meshBasicMaterial map={art} toneMapped={false} />
      </mesh>
    </group>
  );
}

function StudentAtDesk({
  student,
  seat,
  isMe,
  isOnline,
  showName,
  speech,
  animate,
  onSelect,
}: {
  student: Seat;
  seat: Point;
  isMe: boolean;
  isOnline: boolean;
  showName: boolean;
  /** What they just said in chat. */
  speech?: string;
  animate: boolean;
  onSelect?: () => void;
}) {
  return (
    <group position={seat}>
      <Clickable onClick={onSelect}>
        <group position={[0, 0, 0.62]}>
          <Person seed={student.id} seated highlighted={isMe} waving={speech !== undefined} animate={animate} />
        </group>
      </Clickable>
      {isOnline ? (
        <mesh position={[0, 0.015, 0.62]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.42, 0.56, 40]} />
          <meshBasicMaterial color={tokens["teal-500"]} toneMapped={false} />
        </mesh>
      ) : null}
      {showName ? (
        <Label position={[0, 1.72, 0.62]} onClick={onSelect} pressed={isMe || undefined}>
          {isOnline ? (
            <>
              <span className="size-2 rounded-pill bg-teal-500" aria-hidden />
              <span className="sr-only">Here now:</span>
            </>
          ) : null}
          <span className="max-w-28 truncate text-sm font-semibold">{isMe ? "You" : student.name}</span>
        </Label>
      ) : null}
      {speech ? (
        <SpeechBubble position={[0, showName ? 2.15 : 1.75, 0.62]} name={isMe ? "You" : student.name} text={speech} />
      ) : null}
    </group>
  );
}

/** A slowly turning object on each stand that hints at the skill. */
function SkillProp({ skill, color, animate }: { skill: SkillId; color: string; animate: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (ref.current && animate) ref.current.rotation.y += Math.min(delta, 0.1) * 0.6;
  });
  const material = <meshStandardMaterial color={color} roughness={0.35} />;
  return (
    <group ref={ref} position={[0, 1.14, 0]}>
      {skill === "memory"
        ? [-0.2, 0, 0.2].map((x, index) => (
            <mesh key={x} position={[x, 0.04 + index * 0.05, 0]} castShadow>
              <boxGeometry args={[0.15, 0.24, 0.03]} />
              {material}
            </mesh>
          ))
        : null}
      {skill === "logic"
        ? [0, 1, 2].map((index) => (
            <mesh key={index} position={[0, -0.06 + index * 0.15, 0]} castShadow>
              <boxGeometry args={[0.36 - index * 0.11, 0.14, 0.36 - index * 0.11]} />
              {material}
            </mesh>
          ))
        : null}
      {skill === "focus" ? (
        <>
          <mesh position={[0, 0.08, 0]} castShadow>
            <torusGeometry args={[0.2, 0.035, 12, 36]} />
            {material}
          </mesh>
          <mesh position={[0, 0.08, 0]}>
            <sphereGeometry args={[0.08, 18, 14]} />
            {material}
          </mesh>
        </>
      ) : null}
      {skill === "spatial" ? (
        <mesh position={[0, 0.1, 0]} castShadow>
          <octahedronGeometry args={[0.24]} />
          {material}
        </mesh>
      ) : null}
      {skill === "verbal"
        ? [0, 1, 2].map((index) => (
            <mesh key={index} position={[0, -0.08 + index * 0.08, 0]} rotation={[0, index * 0.5, 0]} castShadow>
              <boxGeometry args={[0.4, 0.07, 0.28]} />
              {material}
            </mesh>
          ))
        : null}
    </group>
  );
}

function Coach({
  skill,
  selected,
  animate,
  onSelect,
}: {
  skill: Skill;
  selected: boolean;
  animate: boolean;
  /** Left out until the student has sat down. */
  onSelect?: () => void;
}) {
  const color = tokens[skill.accent];
  return (
    <group position={COACH_SPOTS[skill.id]}>
      <Clickable onClick={onSelect}>
        <group rotation={[0, Math.PI, 0]}>
          <Person seed={`coach-${skill.coach}`} shirt={color} highlighted={selected} waving={selected} animate={animate} />
        </group>
        <group position={[0.85, 0, 0.4]}>
          <RoundedBox args={[0.62, 0.96, 0.52]} radius={0.06} position={[0, 0.48, 0]} castShadow receiveShadow>
            <meshStandardMaterial color={palette.trim} roughness={0.6} />
          </RoundedBox>
          <SkillProp skill={skill.id} color={color} animate={animate} />
        </group>
        <mesh position={[0.3, 0.012, 0.15]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1.3, 48]} />
          <meshBasicMaterial color={color} transparent opacity={selected ? 0.5 : 0.2} />
        </mesh>
      </Clickable>
      {onSelect ? (
        <Label position={[0.25, 0.4, 0.85]} onClick={onSelect} pressed={selected}>
          <span className="text-center">
            <span className="block text-sm font-bold">{skill.name}</span>
            <span className={`block text-xs ${selected ? "" : "text-ink-muted"}`}>with {skill.coach}</span>
          </span>
        </Label>
      ) : null}
    </group>
  );
}

export function Classroom({
  title,
  students,
  meId,
  onlineIds,
  board,
  selectedSkill,
  showNames,
  speech,
  animate,
  onSelectStudent,
  onSelectSkill,
}: {
  title: string;
  students: Seat[];
  /** The seated student, or null while someone is choosing a name. */
  meId: string | null;
  onlineIds: ReadonlySet<string>;
  board: BoardText;
  selectedSkill: SkillId | null;
  showNames: boolean;
  /** What students just said in chat, by student id. */
  speech: Readonly<Record<string, string>>;
  animate: boolean;
  onSelectStudent: (id: string) => void;
  onSelectSkill: (skill: SkillId) => void;
}) {
  return (
    <group>
      <Walls />
      {FURNITURE.map((part, index) => (
        <SeatBoxes key={index} {...part} />
      ))}
      <Board board={board} />
      <ClassPoster title={title} online={onlineIds.size} />
      <Suspense fallback={null}>
        <SpacePoster />
      </Suspense>
      {students.slice(0, SEATS.length).map((student, index) => (
        <StudentAtDesk
          key={student.id}
          student={student}
          seat={SEATS[index]}
          isMe={student.id === meId}
          isOnline={onlineIds.has(student.id)}
          showName={showNames}
          speech={speech[student.id]}
          animate={animate}
          onSelect={meId === null ? () => onSelectStudent(student.id) : undefined}
        />
      ))}
      {SKILLS.map((skill) => (
        <Coach
          key={skill.id}
          skill={skill}
          selected={selectedSkill === skill.id}
          animate={animate}
          onSelect={meId === null ? undefined : () => onSelectSkill(skill.id)}
        />
      ))}
    </group>
  );
}
