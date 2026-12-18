import type Phaser from 'phaser'
import type { Rect } from './playerLogic'

const STEP = 4

/** 水面：半透明水體 + 會起伏的波浪與亮線。rects 是每一列水的範圍（Geometry.water）。 */
export class Water {
  private readonly gfx: Phaser.GameObjects.Graphics
  private readonly pools: { rect: Rect; surface: boolean }[]
  private t = 0

  constructor(scene: Phaser.Scene, rects: Rect[], depth: number) {
    this.gfx = scene.add.graphics().setDepth(depth)
    this.pools = rects.map((rect) => ({
      rect,
      surface: !rects.some(
        (o) => o.y + o.h === rect.y && o.x < rect.x + rect.w && o.x + o.w > rect.x,
      ),
    }))
  }

  update(dt: number) {
    if (this.pools.length === 0) return
    this.t += dt
    const g = this.gfx
    g.clear()
    for (const { rect, surface } of this.pools) {
      const { x, y, w, h } = rect
      g.fillStyle(0x2f86d6, 0.5)
      if (!surface) {
        g.fillRect(x, y, w, h)
        continue
      }
      const wave = (px: number) =>
        y + 3 + Math.sin(px * 0.09 + this.t * 2.4) * 1.5 + Math.sin(px * 0.05 - this.t * 1.5)
      const top: { x: number; y: number }[] = []
      for (let px = x; px <= x + w; px += STEP) top.push({ x: px, y: wave(px) })
      g.fillPoints([...top, { x: x + w, y: y + h }, { x, y: y + h }], true)
      g.lineStyle(3, 0x9fe0ff, 0.6)
      g.strokePoints(top.map((p) => ({ x: p.x, y: p.y + 2 })))
      g.lineStyle(1.6, 0xffffff, 0.95)
      g.strokePoints(top)
    }
  }
}
