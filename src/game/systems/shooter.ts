/** 最終戰第二階段（流星射擊）的純邏輯：移動範圍、水晶外殼開合、招式順序。不依賴 Phaser。 */
import { bossPhase } from '../entities/bosses/bossLogic'
import type { BossPhase } from '../entities/bosses/bossLogic'

export const CORE_MAX_HP = 45
export const SHIP_SPEED = 190
export const SHOT_GAP = 0.22
/** 流星可以飛的範圍（世界座標）：右邊留給黑霧水晶 */
export const SHIP_BOUNDS = { minX: 30, maxX: 400, minY: 40, maxY: 330 }

export interface Vec {
  x: number
  y: number
}

/** 依方向（-1 / 0 / 1）移動 dt 秒，斜飛不會比較快，出不了範圍。 */
export function moveShip(at: Vec, dx: number, dy: number, dt: number): Vec {
  const len = Math.hypot(dx, dy) || 1
  const step = (SHIP_SPEED * dt) / len
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
  return {
    x: clamp(at.x + dx * step, SHIP_BOUNDS.minX, SHIP_BOUNDS.maxX),
    y: clamp(at.y + dy * step, SHIP_BOUNDS.minY, SHIP_BOUNDS.maxY),
  }
}

/** 水晶外殼：合上 closed 秒（打不到）→ 打開 open 秒露出核心，循環。 */
export const SHELL: Record<BossPhase, { closed: number; open: number; rest: number }> = {
  1: { closed: 3.5, open: 3, rest: 1.8 },
  2: { closed: 3, open: 3, rest: 1.3 },
}

export function coreOpen(time: number, hp: number): boolean {
  const { closed, open } = SHELL[bossPhase(hp, CORE_MAX_HP)]
  return time % (closed + open) >= closed
}

/** 扇形、一圈、隕石、留一個缺口的彈牆、螺旋 */
export type CoreAttack = 'spread' | 'ring' | 'rocks' | 'wall' | 'spiral'
export const CORE_ORDER: readonly CoreAttack[] = ['spread', 'rocks', 'ring', 'wall', 'spiral']

export function nextCoreAttack(prev: CoreAttack | null): CoreAttack {
  if (prev === null) return CORE_ORDER[0]
  return CORE_ORDER[(CORE_ORDER.indexOf(prev) + 1) % CORE_ORDER.length]
}

export const CORE_PHASES: Record<BossPhase, { spread: number; ring: number; rocks: number }> = {
  1: { spread: 3, ring: 10, rocks: 2 },
  2: { spread: 5, ring: 14, rocks: 3 },
}
