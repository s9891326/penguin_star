import { FX } from '../art/fxTextures'
import type { FxKey } from '../art/fxTextures'
import { spriteFx } from '../systems/fx'
import type { Rect } from '../entities/playerLogic'
import { overlaps } from '../entities/playerLogic'
import type { AbilityHost } from './types'

/** 玩家前方的矩形（從身體中心往面向方向延伸 w，高 h，垂直置中於身體）。 */
export function frontRect(host: AbilityHost, w: number, h: number): Rect {
  return { x: host.facing > 0 ? host.x : host.x - w, y: host.y - h / 2, w, h }
}

/** 對矩形內所有活著的目標呼叫 fn（先複製清單，fn 可以讓目標消失）。 */
export function forTargetsIn(
  host: AbilityHost,
  area: Rect,
  fn: (t: ReturnType<AbilityHost['targets']>[number]) => void,
) {
  for (const t of [...host.targets()]) if (t.alive && overlaps(area, t.bounds())) fn(t)
}

/** 目標在玩家的哪一側（+1 = 右邊），用來決定擊退方向。 */
export function sideOf(host: AbilityHost, t: { bounds(): Rect }): 1 | -1 {
  const b = t.bounds()
  return b.x + b.w / 2 >= host.x ? 1 : -1
}

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  color: number
  life: number
  /** 貼圖（預設圓點）、結束時的大小倍率、旋轉 */
  key?: FxKey
  grow?: number
  spin?: number
}

/** 一顆往 (vx, vy) 飛、邊飛邊變小（grow > 1 則變大）淡出的粒子。 */
export function particle(host: AbilityHost, p: Particle) {
  spriteFx(host.scene, p.key ?? FX.dot, {
    x: p.x,
    y: p.y,
    dx: p.vx * p.life,
    dy: p.vy * p.life,
    size: p.radius * 2,
    color: p.color,
    life: p.life,
    grow: p.grow,
    angle: Math.random() * 360,
    spin: p.spin,
    ease: 'Linear',
  })
}
