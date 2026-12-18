import type { Enemy, EnemyContext } from './Enemy'
import { createFoe, FOE_KINDS } from './foes'
import type { FoeKind } from './foes'
import { createEnemy as createW1Enemy } from './w1'
import type { W1Kind } from './w1'

/** 所有普通敵人的種類（W1 的 4 種 + P9 的 6 種能力來源）。 */
export type EnemyKind = W1Kind | FoeKind

/** 依種類生成敵人。x = 中心、feetY = 腳底（跳跳魚是水中潛伏點）。 */
export function createEnemy(kind: EnemyKind, ctx: EnemyContext, x: number, feetY: number): Enemy {
  return kind in FOE_KINDS
    ? createFoe(kind as FoeKind, ctx, x, feetY)
    : createW1Enemy(kind as W1Kind, ctx, x, feetY)
}
