import { SKILLS } from "@/lib/training/skills";
import { GRADES, type Grade, type Seat, type SkillId } from "@/lib/training/types";

export type Point = [x: number, y: number, z: number];

/** Units are roughly metres. The board is on the wall at negative z. */
export const ROOM = { halfWidth: 9, front: -7, back: 8, height: 6.35 };

const COLUMNS = [-1.2, 1.2, -3.6, 3.6, -6, 6];
const ROWS = 4;

export const SEATS_PER_ROOM = COLUMNS.length * ROWS;

/** Seats fill from the front and middle outwards, so small classes sit together. */
export const SEATS: Point[] = Array.from({ length: SEATS_PER_ROOM }, (_, index) => [
  COLUMNS[index % COLUMNS.length],
  0,
  -1.2 + Math.floor(index / COLUMNS.length) * 1.75,
]);

export const COACH_SPOTS = Object.fromEntries(
  SKILLS.map((skill, index) => [skill.id, [(index - 2) * 3.3, 0, -4.7]]),
) as Record<SkillId, Point>;

export const BUILDING = { width: 18, height: 10.3 };
const WINDOW_COLUMNS = [-6.9, -3.7, 3.7, 6.9];
const FLOORS = [1.9, 5.2, 8.5];

const windowSpot = (index: number): Point => [
  WINDOW_COLUMNS[index % WINDOW_COLUMNS.length],
  FLOORS[Math.floor(index / WINDOW_COLUMNS.length)],
  0,
];

/** Four classes on each floor, with the youngest on the ground floor. */
export const CLASS_WINDOWS: Array<{ grade: Grade; spot: Point }> = GRADES.map((grade, index) => ({
  grade,
  spot: windowSpot(index),
}));
/** In the tower, above the sign. */
export const STAFF_WINDOW: Point = [0, 6.3, 0.42];

/** A class larger than one room is split into several, in list order. */
export function splitIntoRooms(students: Seat[]): Seat[][] {
  const rooms: Seat[][] = [];
  for (let i = 0; i < students.length; i += SEATS_PER_ROOM) rooms.push(students.slice(i, i + SEATS_PER_ROOM));
  return rooms.length > 0 ? rooms : [[]];
}
