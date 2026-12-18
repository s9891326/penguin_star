import Phaser from 'phaser'
import { overlaps, pointInRects } from '../playerLogic'
import type { EnemyContext } from './Enemy'

export interface ProjectileSpec {
  x: number
  y: number
  vx: number
  vy: number
  gravity: number
  radius: number
  color: number
  stroke: number
  life: number
}

/** 敵人射出的彈（火球、雪球）：碰到玩家造成傷害，撞牆 / 落地消失。不用物理引擎，自己積分。 */
export class EnemyProjectile {
  private ctx: EnemyContext
  private spec: ProjectileSpec
  private shape: Phaser.GameObjects.Arc
  private vy: number
  private life: number

  constructor(ctx: EnemyContext, spec: ProjectileSpec) {
    this.ctx = ctx
    this.spec = spec
    this.vy = spec.vy
    this.life = spec.life
    this.shape = ctx.scene.add
      .circle(spec.x, spec.y, spec.radius, spec.color)
      .setStrokeStyle(1.5, spec.stroke)
      .setDepth(6)
    ctx.scene.events.on(Phaser.Scenes.Events.UPDATE, this.step, this)
  }

  private step(_time: number, delta: number) {
    const dt = Math.min(delta, 50) / 1000
    const { spec, shape, ctx } = this
    this.vy += spec.gravity * dt
    shape.x += spec.vx * dt
    shape.y += this.vy * dt
    this.life -= dt

    const r = spec.radius
    const box = { x: shape.x - r, y: shape.y - r, w: r * 2, h: r * 2 }
    const player = ctx.playerBounds()
    if (player && overlaps(box, player)) {
      // 舉著雨傘時，從頭頂落下的彈會被擋掉
      const blocked = ctx.playerShielded() && this.vy > 0 && shape.y <= player.y + 8
      if (!blocked) ctx.hurtPlayer(spec.vx >= 0 ? 1 : -1)
      this.pop()
    } else if (this.life <= 0 || pointInRects(shape.x, shape.y, ctx.geo.solids)) {
      this.pop()
    }
  }

  private pop() {
    const { x, y } = this.shape
    const { scene } = this.ctx
    this.destroy()
    const puff = scene.add.circle(x, y, this.spec.radius, this.spec.color, 0.8).setDepth(7)
    scene.tweens.add({
      targets: puff,
      scale: 2,
      alpha: 0,
      duration: 160,
      onComplete: () => puff.destroy(),
    })
  }

  private destroy() {
    this.ctx.scene.events.off(Phaser.Scenes.Events.UPDATE, this.step, this)
    this.shape.destroy()
  }
}
