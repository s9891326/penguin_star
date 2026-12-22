import type Phaser from 'phaser'
import { ART_SCALE } from '../art/artScale'
import { FX, FX_SIZE } from '../art/fxTextures'
import { spriteFx } from '../systems/fx'

const TRAIL_INTERVAL = 0.03

/** 飛行中的彈（火球、雪球、軟木塞、炸彈）：描邊圓球 + 反光 + 拖尾。 */
export class BallView {
  private readonly scene: Phaser.Scene
  private readonly root: Phaser.GameObjects.Container
  private readonly radius: number
  private readonly color: number
  private trail = 0

  constructor(
    scene: Phaser.Scene,
    spec: {
      x: number
      y: number
      radius: number
      color: number
      stroke: number
      texture?: string
    },
  ) {
    this.scene = scene
    this.radius = spec.radius
    this.color = spec.color
    const ball = (x: number, y: number, r: number, color: number, alpha = 1) =>
      scene.add
        .image(x, y, FX.dot)
        .setScale((r * 2) / FX_SIZE)
        .setTint(color)
        .setAlpha(alpha)
    const r = spec.radius
    const parts = spec.texture
      ? [scene.add.image(0, 0, spec.texture).setScale(1 / ART_SCALE)]
      : [
          ball(0, 0, r + 1.6, spec.stroke),
          ball(0, 0, r, spec.color),
          ball(-r * 0.3, -r * 0.35, r * 0.35, 0xffffff, 0.85),
        ]
    this.root = scene.add.container(spec.x, spec.y, parts).setDepth(6)
  }

  get x() {
    return this.root.x
  }
  get y() {
    return this.root.y
  }

  move(dx: number, dy: number, dt: number) {
    this.trail -= dt
    if (this.trail <= 0) {
      this.trail = TRAIL_INTERVAL
      const { x, y } = this.root
      const size = this.radius * 1.9
      spriteFx(this.scene, FX.dot, {
        x,
        y,
        size,
        color: this.color,
        alpha: 0.5,
        life: 0.2,
        depth: 5,
      })
    }
    this.root.x += dx
    this.root.y += dy
  }

  destroy() {
    this.root.destroy()
  }
}
