import Phaser from 'phaser'
import { ART_SCALE } from '../art/artScale'
import { burst } from '../systems/fx'
import type { Rect } from './playerLogic'

const LIFE = 7
const BLINK_AT = 1.5
const KICK_SPEED = 200
const DRAG = 180

/** 被冰凍的敵人變成的冰塊：不動的實心體（可當踏板），從側面推 / 踢會滑行並撞傷敵人，時間到融化。 */
export class IceBlock {
  readonly shape: Phaser.GameObjects.Rectangle
  alive = true
  private body: Phaser.Physics.Arcade.Body
  private life = LIFE
  /** 冰塊裡凍住的敵人與表面反光 */
  private inside: Phaser.GameObjects.Container

  constructor(
    scene: Phaser.Scene,
    bounds: Rect,
    group: Phaser.Physics.Arcade.Group,
    texture: string,
    flipX: boolean,
  ) {
    this.shape = scene.add
      .rectangle(
        bounds.x + bounds.w / 2,
        bounds.y + bounds.h / 2,
        bounds.w + 2,
        bounds.h + 2,
        0x9fe3ff,
        0.62,
      )
      .setStrokeStyle(2, 0xf4fcff)
      .setDepth(5)
    const { width: w, height: h } = this.shape
    const enemy = scene.add
      .image(0, h / 2, texture)
      .setOrigin(0.5, 1)
      .setFlipX(flipX)
    enemy.setScale(1 / ART_SCALE).setTint(0xbfeaff)
    const shine = scene.add.graphics()
    shine.lineStyle(2, 0xffffff, 0.9)
    shine.lineBetween(-w / 2 + 4, -h / 2 + 8, -w / 2 + 8, -h / 2 + 4)
    shine.lineBetween(-w / 2 + 4, -h / 2 + 14, -w / 2 + 14, -h / 2 + 4)
    this.inside = scene.add.container(this.shape.x, this.shape.y, [enemy, shine]).setDepth(4)
    this.shape.setData('ice', this)
    group.add(this.shape)
    this.body = this.shape.body as Phaser.Physics.Arcade.Body
    this.body.setMass(100) // 敵人推不動它；玩家碰撞時才暫時鎖成不可動（見 lock）
    this.body.setCollideWorldBounds(true)
    this.body.setDragX(DRAG)
  }

  get sliding() {
    return Math.abs(this.body.velocity.x) > 50
  }

  get velocityX() {
    return this.body.velocity.x
  }

  bounds(): Rect {
    const b = this.body
    return { x: b.position.x, y: b.position.y, w: b.width, h: b.height }
  }

  /** 與玩家碰撞的瞬間設為不可動，玩家才能站在上面而不是把它推走。 */
  lock(on: boolean) {
    this.body.setImmovable(on)
  }

  kick(dir: 1 | -1) {
    this.body.velocity.x = dir * KICK_SPEED
  }

  update(dt: number) {
    if (!this.alive) return
    this.life -= dt
    if (this.life <= 0 || this.shape.y > this.shape.scene.physics.world.bounds.bottom + 64) {
      this.destroy()
      return
    }
    this.inside.setPosition(this.body.center.x, this.body.center.y)
    this.shape.setAlpha(this.life < BLINK_AT ? (Math.floor(this.life * 8) % 2 ? 0.35 : 0.9) : 0.9)
  }

  destroy() {
    if (!this.alive) return
    this.alive = false
    const { x, y, scene } = this.shape
    burst(scene, x, y, { count: 8, colors: [0xffffff, 0xbfeaff, 0x8fd6f7], spread: 24 })
    this.inside.destroy()
    this.shape.destroy()
  }
}
