import type Phaser from 'phaser'
import type { Rect } from './playerLogic'

const COLOR = 0xb58cff
const ARROW_GAP = 56

/** W7 反轉區的外觀：淡紫色的框，裡面一排排左右交換的箭頭慢慢飄。 */
export class MirrorZone {
  readonly rect: Rect
  private readonly g: Phaser.GameObjects.Graphics
  private t = 0

  constructor(scene: Phaser.Scene, rect: Rect) {
    this.rect = rect
    this.g = scene.add.graphics().setDepth(2)
  }

  update(dt: number) {
    this.t += dt
    const { g, rect: r } = this
    g.clear()
    g.fillStyle(COLOR, 0.16)
    g.fillRect(r.x, r.y, r.w, r.h)
    g.lineStyle(2, COLOR, 0.55 + Math.sin(this.t * 3) * 0.2)
    g.lineBetween(r.x, r.y, r.x, r.y + r.h)
    g.lineBetween(r.x + r.w, r.y, r.x + r.w, r.y + r.h)
    g.lineStyle(1.5, 0xe6dcff, 0.4)
    const cols = Math.max(1, Math.floor(r.w / ARROW_GAP))
    const rows = Math.max(1, Math.floor(r.h / ARROW_GAP))
    const sway = Math.sin(this.t * 1.6) * 5
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        const x = r.x + ((i + 0.5) * r.w) / cols
        const y = r.y + ((j + 0.5) * r.h) / rows
        this.arrow(x + sway, y - 4, 1)
        this.arrow(x - sway, y + 4, -1)
      }
  }

  private arrow(x: number, y: number, dir: 1 | -1) {
    this.g.lineBetween(x - 8, y, x + 8, y)
    this.g.lineBetween(x + dir * 8, y, x + dir * 4, y - 3)
    this.g.lineBetween(x + dir * 8, y, x + dir * 4, y + 3)
  }
}
