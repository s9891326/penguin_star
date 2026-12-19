import type Phaser from 'phaser'
import { CURRENT_SPEED, tideLevel, tideSurface } from '../systems/ocean'
import { overlaps, pointInRects } from './playerLogic'
import type { Rect } from './playerLogic'

/** W4 珊瑚冰宮的關卡物件：潮汐區、水流區。邏輯（潮位曲線、水面高度）在 systems/ocean.ts。 */

const CURRENT_DEPTH = 8
const TIDE_MARK_DEPTH = 7

/**
 * 潮汐區：一個會升降的水體。建構時把自己的水體矩形放進 geo.water（玩家與 Water 都讀同一份），
 * 之後每幀改這個矩形的 y / h。rect = 高潮時的範圍，drop = 低潮時水面降低的 px。
 */
export class TideZone {
  /** 目前的水體（和 geo.water 裡是同一個物件） */
  readonly pool: Rect
  private readonly high: Rect
  private readonly drop: number
  private readonly phase: number
  private readonly gfx: Phaser.GameObjects.Graphics
  private t = 0

  constructor(scene: Phaser.Scene, water: Rect[], rect: Rect, drop: number, phase: number) {
    this.high = rect
    this.drop = drop
    this.phase = phase
    this.pool = { ...rect }
    water.push(this.pool)
    this.gfx = scene.add.graphics().setDepth(TIDE_MARK_DEPTH)
    this.update(0)
  }

  /** 目前的潮位（1 = 高潮、0 = 低潮） */
  get level() {
    return tideLevel(this.t, this.phase)
  }

  update(dt: number) {
    this.t += dt
    const level = this.level
    const { y, h } = tideSurface(this.high.y, this.drop, this.high.y + this.high.h, level)
    this.pool.y = y
    this.pool.h = h
    // 水面退下去之後，在高潮線的位置留一道淡淡的水痕，讓玩家知道水會漲到哪
    const g = this.gfx
    g.clear()
    if (level < 1) {
      g.lineStyle(1, 0xbfeaff, 0.35 * (1 - level) + 0.1)
      for (let x = this.high.x; x < this.high.x + this.high.w; x += 8)
        g.lineBetween(x, this.high.y + 3, x + 4, this.high.y + 3)
    }
  }

  destroy() {
    this.gfx.destroy()
  }
}

/** 水流：矩形範圍內「在水中」的玩家被往一個方向推；畫面上用往同方向漂的小氣泡表示。 */
export class CurrentZone {
  readonly rect: Rect
  readonly dx: number
  readonly dy: number
  private readonly gfx: Phaser.GameObjects.Graphics
  private readonly bubbles: { u: number; v: number; r: number; speed: number }[]
  private t = 0

  constructor(scene: Phaser.Scene, rect: Rect, dx: number, dy: number) {
    this.rect = rect
    this.dx = dx
    this.dy = dy
    this.gfx = scene.add.graphics().setDepth(CURRENT_DEPTH)
    // 氣泡的位置用「假亂數」排好，才不會每次進關都不一樣
    const n = Math.max(6, Math.round((rect.w * rect.h) / 1400))
    this.bubbles = Array.from({ length: n }, (_, i) => ({
      u: (i * 0.618) % 1,
      v: (i * 0.382 + 0.11) % 1,
      r: 1 + ((i * 5) % 3) * 0.5,
      speed: 70 + ((i * 17) % 50),
    }))
  }

  /** 玩家（包圍盒 + 中心是否在水中）會被這股水流推嗎？ */
  pushes(player: Rect, water: Rect[]): boolean {
    return (
      overlaps(player, this.rect) &&
      pointInRects(player.x + player.w / 2, player.y + player.h / 2, water)
    )
  }

  /** 這一幀推動的位移 */
  step(dt: number): { dx: number; dy: number } {
    return { dx: this.dx * CURRENT_SPEED * dt, dy: this.dy * CURRENT_SPEED * dt }
  }

  update(dt: number) {
    this.t += dt
    const { rect: r, gfx: g } = this
    g.clear()
    const horizontal = this.dx !== 0
    const span = horizontal ? r.w : r.h
    for (const b of this.bubbles) {
      const along =
        (((b.u * span + this.t * b.speed * (horizontal ? this.dx : this.dy)) % span) + span) % span
      const x = horizontal ? r.x + along : r.x + b.v * r.w
      const y = horizontal ? r.y + b.v * r.h : r.y + along
      g.lineStyle(1, 0xffffff, 0.5)
      g.strokeCircle(x, y, b.r)
      // 往流向拖一小條尾巴
      g.lineStyle(1, 0xd8f4ff, 0.35)
      g.lineBetween(x, y, x - this.dx * 6, y - this.dy * 6)
    }
  }

  destroy() {
    this.gfx.destroy()
  }
}
