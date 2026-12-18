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
}

/** 一顆往 (vx, vy) 飛、邊飛邊變小淡出的小圓粒子。 */
export function particle(host: AbilityHost, p: Particle) {
  const dot = host.scene.add.circle(p.x, p.y, p.radius, p.color).setDepth(7)
  host.scene.tweens.add({
    targets: dot,
    x: p.x + p.vx * p.life,
    y: p.y + p.vy * p.life,
    alpha: 0,
    scale: 0.3,
    duration: p.life * 1000,
    onComplete: () => dot.destroy(),
  })
}
