import Phaser from 'phaser'
import type { ProjectileSpec } from '../abilities/types'
import { FX } from '../art/fxTextures'
import { burst, shockRing, spriteFx } from '../systems/fx'
import { BallView } from './ballView'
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
  private shape: BallView
  private vy: number
  private life: number

  constructor(scene: Phaser.Scene, spec: ProjectileSpec, link: PlayerLink, walls: Rect[]) {
    this.scene = scene
    this.spec = spec
    this.link = link
    this.walls = walls
    this.vy = spec.vy
    this.life = spec.life
    this.shape = new BallView(scene, spec)
    scene.events.on(Phaser.Scenes.Events.UPDATE, this.step, this)
  }

  private step(_time: number, delta: number) {
    const dt = Math.min(delta, 50) / 1000
    const { spec, shape } = this
    const prevX = shape.x
    const prevY = shape.y
    this.vy += spec.gravity * dt
    shape.move(spec.vx * dt, this.vy * dt, dt)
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
      shockRing(this.scene, x, y, this.spec.radius * 3, 0xfff3b0)
      burst(this.scene, x, y, { count: 5, colors: [0xffffff, 0xffe9a8], star: true, spread: 18 })
    }
  }

  private explode(x: number, y: number, radius: number, damage: number) {
    // 閃光 → 火團往外炸開 → 衝擊圈 + 火星，範圍就是實際傷害範圍
    spriteFx(this.scene, FX.glow, {
      x,
      y,
      size: radius * 3,
      color: 0xfff3b0,
      grow: 1.2,
      life: 0.22,
    })
    const fire = [0xf2502e, 0xff8a2e, 0xffd24a]
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 * i) / 12 + Math.random() * 0.4
      const d = radius * (0.35 + Math.random() * 0.35)
      spriteFx(this.scene, FX.puff, {
        x: x + Math.cos(a) * d * 0.4,
        y: y + Math.sin(a) * d * 0.4,
        dx: Math.cos(a) * d,
        dy: Math.sin(a) * d,
        size: radius * (0.55 + Math.random() * 0.3),
        color: fire[i % 3],
        grow: 1.1,
        spin: 60,
        life: 0.3 + Math.random() * 0.18,
      })
    }
    shockRing(this.scene, x, y, radius * 1.1, 0xffffff)
    burst(this.scene, x, y, {
      count: 10,
      colors: fire,
      spread: radius * 1.2,
      star: true,
      life: 0.5,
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
