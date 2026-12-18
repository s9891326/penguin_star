import Phaser from 'phaser'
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

  constructor(scene: Phaser.Scene, bounds: Rect, group: Phaser.Physics.Arcade.Group) {
    this.shape = scene.add
      .rectangle(
        bounds.x + bounds.w / 2,
        bounds.y + bounds.h / 2,
        bounds.w + 2,
        bounds.h + 2,
        0x9fd8f5,
        0.9,
      )
      .setStrokeStyle(2, 0xe8f8ff)
      .setDepth(4)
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
    this.shape.setAlpha(this.life < BLINK_AT ? (Math.floor(this.life * 8) % 2 ? 0.35 : 0.9) : 0.9)
  }

  destroy() {
    if (!this.alive) return
    this.alive = false
    this.shape.destroy()
  }
}
