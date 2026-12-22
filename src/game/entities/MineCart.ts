import Phaser from 'phaser'
import { ART_SCALE } from '../art/artScale'
import { W2_ITEM_ART } from '../art/levelArt'
import { overlaps } from './playerLogic'
import type { Rect } from './playerLogic'

/** 礦車（W2）：玩家站上去就自己沿軌道往右滾，到終點停住；沒人站著一陣子後慢慢退回起點。 */
export const CART_W = 32
export const CART_H = 16
const SPEED = 120
const ACCEL = 240
const RETURN_SPEED = 90
const RETURN_DELAY = 2.5
const OUTLINE = 0x3a2a20

type State = 'wait' | 'run' | 'arrived' | 'return'

export class MineCart {
  private state: State = 'wait'
  private speed = 0
  private idle = 0
  private wheel = 0
  readonly rail: Rect
  readonly body: Phaser.Physics.Arcade.Body
  private readonly box: Phaser.GameObjects.Rectangle
  private readonly gfx: Phaser.GameObjects.Graphics
  private readonly wheels: Phaser.GameObjects.Graphics
  private readonly cartImg?: Phaser.GameObjects.Image

  /** rail = 軌道範圍（y 是軌道面）；礦車從左端出發。platforms = 玩家站得上去的單向平台群組（只擋上方）。 */
  constructor(scene: Phaser.Scene, rail: Rect, platforms: Phaser.GameObjects.Group) {
    this.rail = rail
    this.box = scene.add
      .rectangle(rail.x + CART_W / 2, rail.y - CART_H / 2, CART_W, CART_H, 0x8a5a3a)
      .setStrokeStyle(2, OUTLINE)
      .setDepth(3)
    scene.physics.add.existing(this.box)
    this.body = this.box.body as Phaser.Physics.Arcade.Body
    this.body.setAllowGravity(false)
    this.body.setImmovable(true)
    this.body.checkCollision.down = false
    this.body.checkCollision.left = false
    this.body.checkCollision.right = false
    platforms.add(this.box)
    this.gfx = scene.add.graphics().setDepth(2)
    this.wheels = scene.add.graphics().setDepth(4)
    if (scene.textures.exists(W2_ITEM_ART.cart.key)) {
      // 有 Gemini 圖：車身改用圖（輪底對齊軌道面），不畫補位輪子
      this.box.setAlpha(0)
      this.cartImg = scene.add
        .image(0, 0, W2_ITEM_ART.cart.key)
        .setOrigin(0.5, 1)
        .setScale(1 / ART_SCALE)
        .setDepth(4)
    }
    this.drawRail(scene)
    this.draw()
  }

  /** 玩家（腳底）是不是站在車上？ */
  carries(player: Rect): boolean {
    // 等整個人上車才發車：一隻腳還在地面時開走，會把人留在原地掉下去
    if (this.state === 'wait' && player.x < this.body.x) return false
    const top = this.body.top
    return (
      player.y + player.h >= top - 2 &&
      player.y + player.h <= top + 4 &&
      overlaps({ x: player.x, y: top - 6, w: player.w, h: 10 }, this.platformRect())
    )
  }

  /** 回到起點（玩家死亡重生時）。 */
  reset() {
    this.state = 'wait'
    this.speed = 0
    this.idle = 0
    this.body.reset(this.rail.x + CART_W / 2, this.rail.y - CART_H / 2)
    this.body.setVelocity(0, 0)
  }

  update(dt: number, riding: boolean) {
    const endX = this.rail.x + this.rail.w - CART_W
    const x = this.body.x
    switch (this.state) {
      case 'wait':
        if (riding) this.state = 'run'
        break
      case 'run':
        this.speed = Math.min(SPEED, this.speed + ACCEL * dt)
        if (x + this.speed * dt >= endX) {
          this.body.x = endX
          this.speed = 0
          this.state = 'arrived'
          this.idle = 0
        }
        break
      case 'arrived':
        this.idle = riding ? 0 : this.idle + dt
        if (this.idle >= RETURN_DELAY) this.state = 'return'
        break
      case 'return':
        if (riding) {
          this.state = 'arrived'
          this.idle = 0
          break
        }
        this.speed = -RETURN_SPEED
        if (x + this.speed * dt <= this.rail.x) {
          this.body.x = this.rail.x
          this.speed = 0
          this.state = 'wait'
        }
        break
    }
    this.body.setVelocityX(this.speed)
    this.wheel += (this.speed * dt) / 5
    this.draw()
  }

  private platformRect(): Rect {
    return { x: this.body.x, y: this.body.y, w: CART_W, h: CART_H }
  }

  private drawRail(scene: Phaser.Scene) {
    const { x, y, w } = this.rail
    const g = this.gfx
    if (this.rail.w > 0 && scene.textures.exists(W2_ITEM_ART.rail.key)) {
      // 軌道圖 16×8，軌面在圖上緣附近；左右重複鋪滿
      scene.add
        .tileSprite(x, y - 1, w, 8, W2_ITEM_ART.rail.key)
        .setOrigin(0, 0)
        .setTileScale(1 / ART_SCALE)
        .setDepth(2)
      return
    }
    // 缺圖後備
    g.fillStyle(0x6b4226, 1)
    for (let tx = x + 4; tx < x + w; tx += 12) g.fillRect(tx, y + 1, 6, 5)
    g.fillStyle(0x7d7d8a, 1)
    g.fillRect(x, y - 1, w, 2)
    g.lineStyle(1, OUTLINE, 1)
    g.strokeRect(x, y - 1, w, 2)
  }

  private draw() {
    const r = this.platformRect()
    if (this.cartImg) {
      this.cartImg.setPosition(r.x + CART_W / 2, r.y + CART_H)
      return
    }
    // 車身是 rectangle（跟著物理 body 走）；輪子與車斗邊緣用 Graphics 疊在上面
    const wheels = this.wheels
    wheels.clear()
    wheels.fillStyle(0x4a4a58, 1)
    wheels.lineStyle(2, OUTLINE, 1)
    for (const wx of [r.x + 8, r.x + CART_W - 8]) {
      wheels.fillCircle(wx, r.y + CART_H, 4)
      wheels.strokeCircle(wx, r.y + CART_H, 4)
      wheels.lineStyle(1, 0xdcdce6, 1)
      wheels.lineBetween(
        wx,
        r.y + CART_H,
        wx + Math.cos(this.wheel) * 3,
        r.y + CART_H + Math.sin(this.wheel) * 3,
      )
      wheels.lineStyle(2, OUTLINE, 1)
    }
    wheels.fillStyle(0xc98a55, 1)
    wheels.fillRect(r.x - 2, r.y - 3, CART_W + 4, 4)
    wheels.strokeRect(r.x - 2, r.y - 3, CART_W + 4, 4)
  }

  destroy() {
    this.box.destroy()
    this.gfx.destroy()
    this.wheels.destroy()
  }
}
