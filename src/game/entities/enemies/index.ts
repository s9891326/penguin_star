import type { Enemy, EnemyContext } from './Enemy'
import { createFoe, FOE_KINDS } from './foes'
import type { FoeKind } from './foes'
import { createEnemy as createW1Enemy } from './w1'
import type { W1Kind } from './w1'
import { createW2Enemy } from './w2'
import type { W2Kind } from './w2'
import { createW3Enemy } from './w3'
import type { W3Kind } from './w3'
import { createW4Enemy } from './w4'
import type { W4Kind } from './w4'
import { createW5Enemy } from './w5'
import type { W5Kind } from './w5'

/** 所有普通敵人的種類（W1 的 4 種 + P9 的 6 種能力來源 + W2 的禿鷹 + W3 的刺刺毛蟲 + W4 的刺刺海膽 + W5 的發條海鷗、齒輪兵）。 */
export type EnemyKind = W1Kind | FoeKind | W2Kind | W3Kind | W4Kind | W5Kind

/** 依種類生成敵人。x = 中心、feetY = 腳底（跳跳魚是水中潛伏點）。 */
export function createEnemy(kind: EnemyKind, ctx: EnemyContext, x: number, feetY: number): Enemy {
  if (kind === 'vulture') return createW2Enemy(kind, ctx, x, feetY)
  if (kind === 'spikyCaterpillar') return createW3Enemy(kind, ctx, x, feetY)
  if (kind === 'spikyUrchin') return createW4Enemy(kind, ctx, x, feetY)
  if (kind === 'clockGull' || kind === 'gearSoldier') return createW5Enemy(kind, ctx, x, feetY)
  return kind in FOE_KINDS
    ? createFoe(kind as FoeKind, ctx, x, feetY)
    : createW1Enemy(kind as W1Kind, ctx, x, feetY)
}
