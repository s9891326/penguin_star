/** BOSS 的純邏輯（階段、招式順序、冰柱位置），不依賴 Phaser，方便測試。 */

export type BossPhase = 1 | 2

/** 血量降到一半以下進入第二階段（變快、加招）。 */
export function bossPhase(hp: number, maxHp: number): BossPhase {
  return hp <= maxHp / 2 ? 2 : 1
}

/** 滾雪球大熊的三種招式，照順序輪流使用。 */
export type BearAttack = 'throw' | 'roll' | 'quake'
export const BEAR_ORDER: readonly BearAttack[] = ['throw', 'roll', 'quake']

/** 下一招（第一次從丟小雪球開始，讓玩家一開場就有東西可以套）。 */
export function nextAttack(prev: BearAttack | null): BearAttack {
  if (prev === null) return BEAR_ORDER[0]
  return BEAR_ORDER[(BEAR_ORDER.indexOf(prev) + 1) % BEAR_ORDER.length]
}

/** 每個階段的數值。 */
export const BEAR_PHASES: Record<
  BossPhase,
  { rest: number; ballSpeed: number; balls: number; icicles: number; throws: number }
> = {
  1: { rest: 1.3, ballSpeed: 120, balls: 1, icicles: 3, throws: 1 },
  2: { rest: 0.8, ballSpeed: 175, balls: 2, icicles: 5, throws: 2 },
}

/**
 * 冰柱掉落的 x：在 [min, max] 之間平均切成 count 段，每段隨機挑一個點（rand 回傳 0–1），
 * 所以不會全擠在一起，也保證留得出縫隙。
 */
export function icicleXs(min: number, max: number, count: number, rand: () => number): number[] {
  const slot = (max - min) / count
  return Array.from({ length: count }, (_, i) => min + slot * (i + 0.15 + rand() * 0.7))
}
