import type { BeakKind, EyeKind } from './penguinParts'

/**
 * 關鍵影格動畫資料。每個影格列出「相對於靜止姿勢」的偏移：
 * x/y（rig 單位）、r（度，順時針為正）、sx/sy（倍率）、a（透明度，只有特效部件用）。
 * 影格沒提到的部件＝靜止姿勢。影格之間補間；表情（眼/嘴）是獨立的離散軌道。
 *
 * 腳不在 torso 底下：torso 大角度旋轉時，腳要自己給位移與同樣的角度，才會留在身體底部。
 * 翅膀角度提醒：r 為正＝翅膀尖端往左（身體後方）；左翅 +、右翅 − 是「往外上舉」。
 */

export const PART_IDS = [
  'root', // 整隻（以腳底為軸）
  'torso', // 身體群組（以身體底部為軸，含翅膀、臉、帽子）
  'wingL',
  'wingR',
  'footL',
  'footR',
  'face', // 眼、嘴、腮紅
  'hat',
  'bulb',
  'sparkleA',
  'sparkleB',
  'sparkleC',
] as const
export type PartId = (typeof PART_IDS)[number]

export interface Pose {
  x?: number
  y?: number
  r?: number
  sx?: number
  sy?: number
  a?: number
}
export type FullPose = Required<Pose>

export const ACTION_NAMES = [
  'idle',
  'walk',
  'run',
  'jump',
  'fall',
  'flap',
  'crouch',
  'slide',
  'lasso',
  'hatFull',
  'swallow',
  'spit',
  'hurt',
  'swim',
  'cheer',
  'idea',
  'victory',
  'dead',
  // 能力專屬攻擊動作（P9）
  'zap',
  'aim',
  'spin',
  'smash',
  'throw',
  'guard',
] as const
export type ActionName = (typeof ACTION_NAMES)[number]

export interface Keyframe {
  /** 0~1，佔整段動畫的比例；第一格必須是 0、最後一格必須是 1 */
  t: number
  parts: Partial<Record<PartId, Pose>>
}

type Track<T> = [t: number, value: T][]

export interface ActionDef {
  /** 毫秒 */
  duration: number
  loop: boolean
  /** 循環時回到的位置（0~1），讓動畫有「進場 + 循環」兩段；預設 0 */
  loopStart?: number
  ease?: 'smooth' | 'linear'
  frames: Keyframe[]
  eyes: Track<EyeKind>
  beak: Track<BeakKind>
}

const k = (t: number, parts: Keyframe['parts']): Keyframe => ({ t, parts })

const FX_PARTS: PartId[] = ['bulb', 'sparkleA', 'sparkleB', 'sparkleC']

const identity = (part: PartId): FullPose => ({
  x: 0,
  y: 0,
  r: 0,
  sx: 1,
  sy: 1,
  a: FX_PARTS.includes(part) ? 0 : 1,
})

const UP = 100 // 翅膀上舉的角度增量

// 閃爍的星星：三顆輪流亮起
const SP = [
  { a: 0.2, sx: 0.4, sy: 0.4 },
  { a: 1, sx: 1.15, sy: 1.15 },
  { a: 0.55, sx: 0.7, sy: 0.7 },
]
const sparkles = (n: number): Keyframe['parts'] => ({
  sparkleA: { ...SP[n % 3], r: n * 25 },
  sparkleB: { ...SP[(n + 1) % 3], r: n * 25 },
  sparkleC: { ...SP[(n + 2) % 3], r: n * 25 },
})

export const ACTIONS: Record<ActionName, ActionDef> = {
  idle: {
    duration: 1800,
    loop: true,
    frames: [
      k(0, {}),
      k(0.5, {
        torso: { sy: 1.035, sx: 0.985 },
        wingL: { r: -4 },
        wingR: { r: 4 },
        hat: { y: -0.6 },
      }),
      k(1, {}),
    ],
    eyes: [
      [0, 'open'],
      [0.88, 'closed'],
      [0.94, 'open'],
    ],
    beak: [[0, 'closed']],
  },

  walk: {
    duration: 640,
    loop: true,
    ease: 'linear',
    frames: [
      k(0, {
        torso: { r: 4 },
        footL: { x: -3 },
        footR: { x: 5 },
        wingL: { r: -8 },
        wingR: { r: 8 },
      }),
      k(0.25, {
        root: { y: -1.6 },
        footL: { x: 3, y: -4 },
        footR: { x: 0 },
      }),
      k(0.5, {
        torso: { r: -4 },
        footL: { x: 5 },
        footR: { x: -3 },
        wingL: { r: 8 },
        wingR: { r: -8 },
      }),
      k(0.75, {
        root: { y: -1.6 },
        footL: { x: 0 },
        footR: { x: 3, y: -4 },
      }),
      k(1, {
        torso: { r: 4 },
        footL: { x: -3 },
        footR: { x: 5 },
        wingL: { r: -8 },
        wingR: { r: 8 },
      }),
    ],
    eyes: [[0, 'open']],
    beak: [[0, 'closed']],
  },

  run: {
    duration: 420,
    loop: true,
    ease: 'linear',
    frames: [
      k(0, {
        torso: { r: 10 },
        footL: { x: -7 },
        footR: { x: 7, y: -2 },
        wingL: { r: 40 },
        wingR: { r: 60 },
        hat: { r: 6, y: -1 },
      }),
      k(0.25, {
        root: { y: -3 },
        torso: { r: 10 },
        footL: { x: 0, y: -6 },
        footR: { x: 0 },
        wingL: { r: 50 },
        wingR: { r: 50 },
        hat: { r: 8, y: -2 },
      }),
      k(0.5, {
        torso: { r: 10 },
        footL: { x: 7, y: -2 },
        footR: { x: -7 },
        wingL: { r: 60 },
        wingR: { r: 40 },
        hat: { r: 6, y: -1 },
      }),
      k(0.75, {
        root: { y: -3 },
        torso: { r: 10 },
        footL: { x: 0 },
        footR: { x: 0, y: -6 },
        wingL: { r: 50 },
        wingR: { r: 50 },
        hat: { r: 8, y: -2 },
      }),
      k(1, {
        torso: { r: 10 },
        footL: { x: -7 },
        footR: { x: 7, y: -2 },
        wingL: { r: 40 },
        wingR: { r: 60 },
        hat: { r: 6, y: -1 },
      }),
    ],
    eyes: [[0, 'determined']],
    beak: [[0, 'closed']],
  },

  jump: {
    duration: 360,
    loop: false,
    frames: [
      k(0, { torso: { sy: 0.85, sx: 1.1 }, wingL: { r: -10 }, wingR: { r: 10 } }),
      k(0.3, {
        torso: { sy: 1.12, sx: 0.92 },
        wingL: { r: 70 },
        wingR: { r: -70 },
        footL: { y: -3 },
        footR: { y: -3 },
      }),
      k(1, {
        torso: { sy: 1.08, sx: 0.94 },
        wingL: { r: UP - 5 },
        wingR: { r: -(UP - 5) },
        footL: { y: -4, x: -1 },
        footR: { y: -4, x: 1 },
        hat: { y: -1.5 },
      }),
    ],
    eyes: [[0, 'open']],
    beak: [
      [0, 'closed'],
      [0.3, 'open'],
    ],
  },

  fall: {
    duration: 500,
    loop: true,
    frames: [
      k(0, {
        torso: { sy: 0.96, sx: 1.05 },
        wingL: { r: 70 },
        wingR: { r: -90 },
        footL: { y: -3, x: -1 },
        footR: { y: -4, x: 1 },
        hat: { y: -3, r: 4 },
      }),
      k(0.5, {
        torso: { sy: 0.96, sx: 1.05 },
        wingL: { r: 90 },
        wingR: { r: -70 },
        footL: { y: -4, x: 1 },
        footR: { y: -3, x: -1 },
        hat: { y: -3.5, r: -4 },
      }),
      k(1, {
        torso: { sy: 0.96, sx: 1.05 },
        wingL: { r: 70 },
        wingR: { r: -90 },
        footL: { y: -3, x: -1 },
        footR: { y: -4, x: 1 },
        hat: { y: -3, r: 4 },
      }),
    ],
    eyes: [[0, 'open']],
    beak: [[0, 'open']],
  },

  flap: {
    duration: 240,
    loop: true,
    frames: [
      k(0, {
        root: { y: 0 },
        wingL: { r: 25 },
        wingR: { r: -25 },
        footL: { y: -3, r: 10 },
        footR: { y: -3, r: -10 },
      }),
      k(0.5, {
        root: { y: -2 },
        torso: { sy: 1.05, sx: 0.97 },
        wingL: { r: 115 },
        wingR: { r: -115 },
        footL: { y: -5, r: 10 },
        footR: { y: -5, r: -10 },
        hat: { y: -2 },
      }),
      k(1, {
        root: { y: 0 },
        wingL: { r: 25 },
        wingR: { r: -25 },
        footL: { y: -3, r: 10 },
        footR: { y: -3, r: -10 },
      }),
    ],
    eyes: [[0, 'determined']],
    beak: [[0, 'open']],
  },

  crouch: {
    duration: 180,
    loop: false,
    frames: [
      k(0, {}),
      k(1, {
        torso: { sy: 0.7, sx: 1.14 },
        wingL: { r: -10 },
        wingR: { r: 10 },
        footL: { x: -2 },
        footR: { x: 2 },
      }),
    ],
    eyes: [[0, 'open']],
    beak: [[0, 'closed']],
  },

  slide: {
    duration: 300,
    loop: true,
    frames: [
      k(0, {
        root: { x: 2, y: 0 },
        torso: { r: 14, sx: 1.2, sy: 0.6 },
        footL: { x: -1, y: -2, r: 14 },
        footR: { x: 2, y: 0, r: 8 },
        wingL: { r: 30 },
        wingR: { r: 40 },
        hat: { r: 4, y: 1 },
      }),
      k(0.5, {
        root: { x: 2, y: -0.8 },
        torso: { r: 16, sx: 1.2, sy: 0.62 },
        footL: { x: -2, y: -1.5, r: 8 },
        footR: { x: 3, y: -0.5, r: 14 },
        wingL: { r: 38 },
        wingR: { r: 32 },
        hat: { r: 6, y: 1 },
      }),
      k(1, {
        root: { x: 2, y: 0 },
        torso: { r: 14, sx: 1.2, sy: 0.6 },
        footL: { x: -1, y: -2, r: 14 },
        footR: { x: 2, y: 0, r: 8 },
        wingL: { r: 30 },
        wingR: { r: 40 },
        hat: { r: 4, y: 1 },
      }),
    ],
    eyes: [[0, 'determined']],
    beak: [[0, 'closed']],
  },

  lasso: {
    duration: 420,
    loop: false,
    frames: [
      k(0, { torso: { r: -8 }, wingR: { r: -30 }, hat: { r: -4 } }),
      k(0.35, {
        torso: { r: 8, sx: 1.03 },
        wingR: { r: -85 },
        wingL: { r: -8 },
        footL: { x: -2 },
        footR: { x: 3 },
      }),
      k(1, { torso: { r: 4 }, wingR: { r: -78 }, wingL: { r: -6 } }),
    ],
    eyes: [[0, 'determined']],
    beak: [
      [0, 'closed'],
      [0.3, 'open'],
    ],
  },

  hatFull: {
    duration: 800,
    loop: true,
    frames: [
      k(0, {
        torso: { sy: 0.97, sx: 1.02 },
        hat: { sx: 1.28, sy: 1.35, y: -2 },
        face: { sx: 1.03 },
      }),
      k(0.5, {
        torso: { sy: 0.95, sx: 1.03 },
        hat: { sx: 1.22, sy: 1.28, y: -1.5, r: 2 },
        face: { sx: 1.05 },
      }),
      k(1, {
        torso: { sy: 0.97, sx: 1.02 },
        hat: { sx: 1.28, sy: 1.35, y: -2 },
        face: { sx: 1.03 },
      }),
    ],
    eyes: [[0, 'open']],
    beak: [[0, 'closed']],
  },

  swallow: {
    duration: 600,
    loop: false,
    frames: [
      k(0, {
        torso: { sy: 0.97, sx: 1.02 },
        hat: { sx: 1.28, sy: 1.35, y: -2 },
      }),
      k(0.3, {
        torso: { sy: 0.92, sx: 1.06 },
        hat: { sx: 1, sy: 0.85, y: 2 },
      }),
      k(0.6, { torso: { sy: 1.05, sx: 0.97 }, hat: { sy: 1.08 } }),
      k(1, {}),
    ],
    eyes: [
      [0, 'open'],
      [0.25, 'closed'],
      [0.7, 'happy'],
    ],
    beak: [
      [0, 'closed'],
      [0.3, 'open'],
      [0.6, 'closed'],
    ],
  },

  spit: {
    duration: 380,
    loop: false,
    frames: [
      k(0, {
        torso: { r: -8, sy: 0.97, sx: 1.02 },
        hat: { sx: 1.28, sy: 1.35, y: -2 },
      }),
      k(0.3, { torso: { r: 8, sy: 1.04, sx: 0.98 }, hat: { sx: 1, sy: 1 } }),
      k(1, {}),
    ],
    eyes: [[0, 'determined']],
    beak: [
      [0, 'closed'],
      [0.2, 'open'],
      [0.8, 'closed'],
    ],
  },

  hurt: {
    duration: 500,
    loop: false,
    frames: [
      k(0, {
        root: { x: -3 },
        torso: { r: -12, sy: 0.9, sx: 1.08 },
        wingL: { r: 80 },
        wingR: { r: -80 },
        hat: { y: -5, r: -15 },
      }),
      k(0.25, {
        root: { x: -3 },
        torso: { r: -5, sy: 0.95, sx: 1.04 },
        wingL: { r: 75 },
        wingR: { r: -75 },
        hat: { y: -4, r: -8 },
      }),
      k(0.5, {
        root: { x: -2 },
        torso: { r: -12, sy: 0.93, sx: 1.05 },
        wingL: { r: 80 },
        wingR: { r: -80 },
        hat: { y: -4, r: -14 },
      }),
      k(1, {
        root: { x: -2 },
        torso: { r: -8, sy: 0.95, sx: 1.03 },
        wingL: { r: 70 },
        wingR: { r: -70 },
        hat: { y: -3, r: -10 },
      }),
    ],
    eyes: [[0, 'hurt']],
    beak: [[0, 'open']],
  },

  swim: {
    duration: 800,
    loop: true,
    frames: [
      k(0, {
        root: { x: -2, y: -6 },
        torso: { r: 48, sx: 0.92, sy: 0.95 },
        wingL: { r: -40 },
        wingR: { r: 40 },
        footL: { x: 2.5, y: -4.7, r: 55 },
        footR: { x: -2.1, y: 5, r: 45 },
      }),
      k(0.5, {
        root: { x: -2, y: -7 },
        torso: { r: 52, sx: 0.92, sy: 0.95 },
        wingL: { r: 10 },
        wingR: { r: -10 },
        footL: { x: 4, y: -6, r: 45 },
        footR: { x: -3.6, y: 6.3, r: 55 },
      }),
      k(1, {
        root: { x: -2, y: -6 },
        torso: { r: 48, sx: 0.92, sy: 0.95 },
        wingL: { r: -40 },
        wingR: { r: 40 },
        footL: { x: 2.5, y: -4.7, r: 55 },
        footR: { x: -2.1, y: 5, r: 45 },
      }),
    ],
    eyes: [[0, 'open']],
    beak: [[0, 'closed']],
  },

  cheer: {
    duration: 900,
    loop: true,
    frames: [
      k(0, {
        torso: { r: -4 },
        wingL: { r: 125 },
        wingR: { r: -128 },
        footR: { x: 7, y: -7, r: -25 },
        hat: { r: -3 },
        ...sparkles(0),
      }),
      k(1 / 3, {
        root: { y: -4 },
        torso: { r: 0, sy: 1.04, sx: 0.98 },
        wingL: { r: 132 },
        wingR: { r: -122 },
        footR: { x: 8, y: -9, r: -30 },
        hat: { y: -1.5, r: -5 },
        ...sparkles(1),
      }),
      k(2 / 3, {
        root: { y: -1 },
        torso: { r: 4 },
        wingL: { r: 122 },
        wingR: { r: -132 },
        footR: { x: 7, y: -7, r: -25 },
        hat: { r: -3 },
        ...sparkles(2),
      }),
      k(1, {
        torso: { r: -4 },
        wingL: { r: 125 },
        wingR: { r: -128 },
        footR: { x: 7, y: -7, r: -25 },
        hat: { r: -3 },
        ...sparkles(0),
      }),
    ],
    eyes: [[0, 'happy']],
    beak: [[0, 'open']],
  },

  idea: {
    duration: 1500,
    loop: true,
    loopStart: 0.3,
    frames: [
      k(0, { wingL: { r: 40 }, bulb: { a: 0, sx: 0.2, sy: 0.2 } }),
      k(0.18, {
        torso: { sy: 1.05, sx: 0.97 },
        wingL: { r: 118 },
        hat: { y: -1.5 },
        bulb: { a: 1, sx: 1.25, sy: 1.25, y: -3 },
      }),
      k(0.3, {
        torso: { r: -2 },
        wingL: { r: 112 },
        bulb: { a: 1, sx: 1, sy: 1 },
      }),
      k(0.65, {
        torso: { r: 2, sy: 1.02 },
        wingL: { r: 122 },
        hat: { y: -0.5 },
        bulb: { a: 1, sx: 1.08, sy: 1.08, y: -1.5 },
      }),
      k(1, {
        torso: { r: -2 },
        wingL: { r: 112 },
        bulb: { a: 1, sx: 1, sy: 1 },
      }),
    ],
    eyes: [[0, 'open']],
    beak: [
      [0, 'closed'],
      [0.12, 'open'],
    ],
  },

  victory: {
    duration: 1500,
    loop: true,
    loopStart: 0.35,
    frames: [
      k(0, { torso: { sy: 0.8, sx: 1.1 }, wingL: { r: -10 }, wingR: { r: 10 } }),
      k(0.12, { torso: { sy: 0.8, sx: 1.1 }, wingL: { r: -10 }, wingR: { r: 10 } }),
      k(0.24, {
        root: { y: -10 },
        torso: { sy: 1.12, sx: 0.92 },
        wingL: { r: 125 },
        wingR: { r: -125 },
        footL: { y: -4 },
        footR: { y: -4 },
        hat: { y: -12, r: 25 },
      }),
      k(0.35, {
        torso: { r: -3 },
        wingL: { r: 125 },
        wingR: { r: -125 },
        hat: { r: -3 },
        ...sparkles(0),
      }),
      k(0.57, {
        root: { y: -3 },
        torso: { r: 0, sy: 1.03 },
        wingL: { r: 132 },
        wingR: { r: -118 },
        hat: { y: -1.5 },
        ...sparkles(1),
      }),
      k(0.79, {
        root: { y: -1 },
        torso: { r: 3 },
        wingL: { r: 118 },
        wingR: { r: -132 },
        ...sparkles(2),
      }),
      k(1, {
        torso: { r: -3 },
        wingL: { r: 125 },
        wingR: { r: -125 },
        hat: { r: -3 },
        ...sparkles(0),
      }),
    ],
    eyes: [[0, 'happy']],
    beak: [[0, 'open']],
  },

  dead: {
    duration: 1000,
    loop: false,
    frames: [
      k(0, {
        torso: { r: -10 },
        wingL: { r: 90 },
        wingR: { r: -90 },
        footL: { y: 1.6, r: -10 },
        footR: { y: -1.5, r: -10 },
        hat: { y: -4, r: -20 },
      }),
      k(0.25, {
        root: { x: 0, y: -16 },
        torso: { r: -30 },
        wingL: { r: 100 },
        wingR: { r: -100 },
        footL: { x: 0.5, y: 4.7, r: -30 },
        footR: { x: -2, y: -4.3, r: -30 },
        hat: { x: -4, y: -10, r: -50 },
      }),
      k(0.65, {
        root: { x: 6, y: -11 },
        torso: { r: -75 },
        wingL: { r: 60 },
        wingR: { r: -60 },
        footL: { x: 5.2, y: 9.8, r: -75 },
        footR: { x: -8.1, y: -7.6, r: -75 },
        hat: { x: -2, y: -14, r: -30 },
      }),
      k(1, {
        root: { x: 11, y: -23 },
        torso: { r: -92 },
        wingL: { r: 30 },
        wingR: { r: -50 },
        footL: { x: 7.8, y: 10.5, r: -82 },
        footR: { x: -10.8, y: -7.5, r: -98 },
        hat: { y: -16, r: 10 },
      }),
    ],
    eyes: [[0, 'hurt']],
    beak: [
      [0, 'open'],
      [0.7, 'closed'],
    ],
  },

  // ───────────── 能力專屬攻擊動作（P9） ─────────────

  /** 雷電帽：雙翅一舉放電，身邊閃星星 */
  zap: {
    duration: 380,
    loop: false,
    frames: [
      k(0, { torso: { sy: 0.95, sx: 1.03 }, wingL: { r: 30 }, wingR: { r: -30 } }),
      k(0.3, {
        root: { y: -2 },
        torso: { sy: 1.06, sx: 0.97 },
        wingL: { r: 120 },
        wingR: { r: -120 },
        hat: { y: -1.5 },
        ...sparkles(1),
      }),
      k(0.7, { torso: { r: 3 }, wingL: { r: 110 }, wingR: { r: -110 }, ...sparkles(2) }),
      k(1, {}),
    ],
    eyes: [[0, 'determined']],
    beak: [
      [0, 'closed'],
      [0.25, 'open'],
      [0.8, 'closed'],
    ],
  },

  /** 神槍手帽：蓄力瞄準，一邊翅膀往前平舉（循環） */
  aim: {
    duration: 600,
    loop: true,
    frames: [
      k(0, { torso: { r: 6, sy: 0.97, sx: 1.02 }, wingR: { r: -88 }, hat: { r: 3 } }),
      k(0.5, { torso: { r: 7, sy: 0.96, sx: 1.03 }, wingR: { r: -92 }, hat: { r: 4 } }),
      k(1, { torso: { r: 6, sy: 0.97, sx: 1.02 }, wingR: { r: -88 }, hat: { r: 3 } }),
    ],
    eyes: [[0, 'determined']],
    beak: [[0, 'closed']],
  },

  /** 旋風帽：雙翅外展、身體快速左右搖擺（循環） */
  spin: {
    duration: 260,
    loop: true,
    frames: [
      k(0, { torso: { r: -16 }, wingL: { r: 85 }, wingR: { r: -85 }, hat: { r: -8 } }),
      k(0.5, { torso: { r: 16 }, wingL: { r: 85 }, wingR: { r: -85 }, hat: { r: 8 } }),
      k(1, { torso: { r: -16 }, wingL: { r: 85 }, wingR: { r: -85 }, hat: { r: -8 } }),
    ],
    eyes: [[0, 'determined']],
    beak: [[0, 'open']],
  },

  /** 工地帽：雙翅舉過頭頂，往前重重敲下 */
  smash: {
    duration: 420,
    loop: false,
    frames: [
      k(0, { torso: { r: -12, sy: 1.03 }, wingL: { r: 140 }, wingR: { r: -140 }, hat: { r: -4 } }),
      k(0.4, {
        root: { y: -1 },
        torso: { r: -14, sy: 1.04 },
        wingL: { r: 150 },
        wingR: { r: -150 },
      }),
      k(0.6, {
        torso: { r: 16, sy: 0.93, sx: 1.05 },
        wingL: { r: -10 },
        wingR: { r: -55 },
        footR: { x: 3 },
        hat: { y: 1 },
      }),
      k(1, {}),
    ],
    eyes: [[0, 'determined']],
    beak: [
      [0, 'closed'],
      [0.55, 'open'],
      [0.85, 'closed'],
    ],
  },

  /** 炸彈帽：翅膀往後一甩，朝前丟出 */
  throw: {
    duration: 380,
    loop: false,
    frames: [
      k(0, { torso: { r: -12 }, wingR: { r: -140 }, hat: { r: -4 } }),
      k(0.4, { torso: { r: 10, sx: 1.03 }, wingR: { r: -50 }, wingL: { r: -6 }, footR: { x: 3 } }),
      k(1, {}),
    ],
    eyes: [[0, 'determined']],
    beak: [
      [0, 'closed'],
      [0.35, 'open'],
    ],
  },

  /** 雨傘帽：雙翅高舉撐著傘（循環） */
  guard: {
    duration: 900,
    loop: true,
    frames: [
      k(0, { torso: { sy: 1.02, sx: 0.99 }, wingL: { r: 128 }, wingR: { r: -128 } }),
      k(0.5, { torso: { sy: 1, sx: 1 }, wingL: { r: 124 }, wingR: { r: -124 }, hat: { y: -0.6 } }),
      k(1, { torso: { sy: 1.02, sx: 0.99 }, wingL: { r: 128 }, wingR: { r: -128 } }),
    ],
    eyes: [[0, 'open']],
    beak: [[0, 'closed']],
  },
}

// ───────────── 取樣（純函式，方便測試）─────────────

export type Poses = Record<PartId, FullPose>

export interface Sample {
  poses: Poses
  eyes: EyeKind
  beak: BeakKind
  finished: boolean
}

/** 經過時間 → 動畫正規化位置 u（0~1）。 */
export function normalizeTime(def: ActionDef, elapsedMs: number): { u: number; finished: boolean } {
  const d = def.duration
  if (elapsedMs < d) return { u: Math.max(0, elapsedMs) / d, finished: false }
  if (!def.loop) return { u: 1, finished: true }
  const ls = def.loopStart ?? 0
  const loopLen = d * (1 - ls)
  return { u: ls + ((elapsedMs - d * ls) % loopLen) / d, finished: false }
}

function trackAt<T>(track: Track<T>, u: number): T {
  let value = track[0][1]
  for (const [t, v] of track) {
    if (t <= u) value = v
    else break
  }
  return value
}

const CHANNELS = ['x', 'y', 'r', 'sx', 'sy', 'a'] as const

/** 兩組姿勢之間的混合（s = 0 → a，1 → b）。 */
export function blendPoses(a: Poses, b: Poses, s: number): Poses {
  const out = {} as Poses
  for (const part of PART_IDS) {
    const pose = {} as FullPose
    for (const ch of CHANNELS) pose[ch] = a[part][ch] + (b[part][ch] - a[part][ch]) * s
    out[part] = pose
  }
  return out
}

export function sampleAction(def: ActionDef, elapsedMs: number): Sample {
  const { u, finished } = normalizeTime(def, elapsedMs)
  const frames = def.frames

  let i = 0
  while (i < frames.length - 2 && u >= frames[i + 1].t) i++
  const a = frames[i]
  const b = frames[Math.min(i + 1, frames.length - 1)]
  const span = b.t - a.t
  let s = span > 0 ? Math.min(1, Math.max(0, (u - a.t) / span)) : 1
  if (def.ease !== 'linear') s = s * s * (3 - 2 * s)

  const poses = {} as Record<PartId, FullPose>
  for (const part of PART_IDS) {
    const base = identity(part)
    const pa = a.parts[part]
    const pb = b.parts[part]
    const out = {} as FullPose
    for (const ch of CHANNELS) {
      const va = pa?.[ch] ?? base[ch]
      const vb = pb?.[ch] ?? base[ch]
      out[ch] = va + (vb - va) * s
    }
    poses[part] = out
  }

  return { poses, eyes: trackAt(def.eyes, u), beak: trackAt(def.beak, u), finished }
}
