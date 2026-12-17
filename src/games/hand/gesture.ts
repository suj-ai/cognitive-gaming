/**
 * Turns the 21 points of a hand into a cursor that can grab. No camera and no
 * MediaPipe here, so tests can check it with made-up hands.
 */

export type Point = { x: number; y: number };

export type HandFrame = {
  /** 0 to 1 across the board, already mirrored so it moves the way the student does. */
  x: number;
  y: number;
  grabbing: boolean;
};

const WRIST = 0;
const THUMB_TIP = 4;
const INDEX_TIP = 8;
/** The knuckle of the middle finger. It stays still while the hand opens and closes. */
const PALM = 9;
const FINGER_TIPS = [8, 12, 16, 20];

/** The middle of the picture covers the whole board, so nobody has to reach to the edge. */
const REACH = 0.64;
const SMOOTHING = 0.5;

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (value: number) => Math.max(0, Math.min(1, value));
const spread = (value: number) => clamp(0.5 + (value - 0.5) / REACH);

/** How closed the hand is, measured against its own size so distance from the camera does not matter. */
export function readHand(points: Point[], aspect = 1) {
  // Points are shares of width and height, so a wide picture squeezes them sideways.
  const at = (index: number) => ({ x: points[index].x * aspect, y: points[index].y });
  const palm = distance(at(WRIST), at(PALM)) || 1e-6;
  const reach = FINGER_TIPS.reduce((sum, tip) => sum + distance(at(WRIST), at(tip)), 0) / FINGER_TIPS.length / palm;
  return { reach, pinch: distance(at(THUMB_TIP), at(INDEX_TIP)) / palm };
}

/**
 * A fist or a pinch both grab. Letting go needs a clearly open hand, so a shaky
 * reading in between does not drop the shape.
 */
export function isGrabbing({ reach, pinch }: ReturnType<typeof readHand>, before: boolean): boolean {
  return before ? reach < 1.5 || pinch < 0.42 : reach < 1.25 || pinch < 0.28;
}

/** The next cursor, smoothed against the last one so it does not shake. */
export function nextFrame(points: Point[], before: HandFrame | null, aspect = 1): HandFrame {
  const raw = { x: spread(1 - points[PALM].x), y: spread(points[PALM].y) };
  const ease = (from: number, to: number) => from + (to - from) * SMOOTHING;
  return {
    x: before ? ease(before.x, raw.x) : raw.x,
    y: before ? ease(before.y, raw.y) : raw.y,
    grabbing: isGrabbing(readHand(points, aspect), before?.grabbing ?? false),
  };
}
