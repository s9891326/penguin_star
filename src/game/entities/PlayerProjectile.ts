import Phaser from 'phaser'
import type { ProjectileSpec } from '../abilities/types'
import { burst } from '../systems/fx'
import { overlaps, pointInRects } from './playerLogic'
import type { Rect } from './playerLogic'
import type { PlayerLink } from './targets'

/**
 * 玩家能力射出的彈（神槍手的軟木塞、炸彈帽的炸彈）：自己積分，命中目標 / 撞牆 / 落地 / 時間到就結束。
 * spec.blast 有設就會爆炸（範圍傷害 + 呼叫 interact('blast')），否則只是消失。
 */
export class PlayerProjectile {
  private scene: Phaser.Scene
  private spec: ProjectileSpec
  private link: PlayerLink
  private walls: Rect[]
  private shape: Phaser.GameObjects.Arc
  private vy: number
  private life: number

  constructor(scene: Phaser.Scene, spec: ProjectileSpec, link: PlayerLink, walls: Rect[]) {
    this.scene = scene
    this.spec = spec
    this.link = link
    this.walls = walls
    this.vy = spec.vy
    this.life = spec.life
    this.shape = scene.add
      .circle(spec.x, spec.y, spec.radius, spec.color)
      .setStrokeStyle(1.5, spec.stroke)
      .setDepth(6)
    scene.events.on(Phaser.Scenes.Events.UPDATE, this.step, this)
  }

  private step(_time: number, delta: number) {
    const dt = Math.min(delta, 50) / 1000
    const { spec, shape } = this
    const prevX = shape.x
    const prevY = shape.y
    this.vy += spec.gravity * dt
    shape.x += spec.vx * dt
    shape.y += this.vy * dt
    this.life -= dt

    const r = spec.radius
    const box: Rect = { x: shape.x - r, y: shape.y - r, w: r * 2, h: r * 2 }
    const hit = this.link.targets().find((t) => t.alive && overlaps(box, t.bounds()))
    if (hit) {
      const dir = spec.vx >= 0 ? 1 : -1
      if (spec.damage > 0) hit.damage(spec.damage, dir)
      if (spec.interact) hit.interact?.(spec.interact)
      this.end(shape.x, shape.y)
    } else if (this.life <= 0) {
      this.end(shape.x, shape.y)
    } else if (pointInRects(shape.x, shape.y, this.walls)) {
      this.end(prevX, prevY) // 撞進牆裡 → 在撞上之前的位置結束
    }
  }

  private end(x: number, y: number) {
    this.destroy()
    const { blast } = this.spec
    if (blast) this.explode(x, y, blast.radius, blast.damage)
    else {
      const spark = this.scene.add.circle(x, y, this.spec.radius, this.spec.color, 0.8).setDepth(7)
      this.scene.tweens.add({
        targets: spark,
        scale: 2,
        alpha: 0,
        duration: 160,
        onComplete: () => spark.destroy(),
      })
    }
  }

  private explode(x: number, y: number, radius: number, damage: number) {
    burst(this.scene, x, y, {
      count: 12,
      colors: [0xffe45c, 0xffb02e, 0xf2704a],
      spread: radius,
      radius: 4,
      life: 0.4,
    })
    const flash = this.scene.add.circle(x, y, radius, 0xfff3b0, 0.7).setDepth(7)
    this.scene.tweens.add({
      targets: flash,
      scale: 1.25,
      alpha: 0,
      duration: 220,
      onComplete: () => flash.destroy(),
    })
    const area: Rect = { x: x - radius, y: y - radius, w: radius * 2, h: radius * 2 }
    for (const t of [...this.link.targets()]) {
      if (!t.alive || !overlaps(area, t.bounds())) continue
      t.damage(damage, t.bounds().x + t.bounds().w / 2 >= x ? 1 : -1)
      t.interact?.('blast')
    }
  }

  private destroy() {
    this.scene.events.off(Phaser.Scenes.Events.UPDATE, this.step, this)
    this.shape.destroy()
  }
}
