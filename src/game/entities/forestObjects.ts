import Phaser from 'phaser'
import { ART_SCALE } from '../art/artScale'
import { W3_ITEM_ART } from '../art/forestArt'
import { FX, FX_SIZE } from '../art/fxTextures'
import { gustState } from '../systems/forest'
import type { GustState } from '../systems/forest'
import { GAME_HEIGHT, GAME_WIDTH, SCREEN_X, SCREEN_Y } from '../view'
import { overlaps } from './playerLogic'
import type { Rect } from './playerLogic'

/** W3 極光森林的關卡物件：風區、燈籠、黑暗遮罩。邏輯（陣風週期、光圈大小）在 systems/forest.ts。 */

const WIND_DEPTH = 8
const DARK_DEPTH = 30

/** 風區：週期性吹陣風，區域內畫出飄動的風線（停風前先飄幾片落葉預告）。推力由 LevelScene 套用。 */
export class WindZone {
  readonly rect: Rect
  readonly dir: 1 | -1
  private readonly g: Phaser.GameObjects.Graphics
  private readonly offset: number
  private readonly streaks: { x: number; y: number; len: number; speed: number }[]
  private t = 0

  constructor(scene: Phaser.Scene, rect: Rect, dir: 1 | -1, index: number) {
    this.rect = rect
    this.dir = dir
    this.offset = index * 0.7
    this.g = scene.add.graphics().setDepth(WIND_DEPTH)
    // 風線的位置固定用「假亂數」排好，才不會每次進關都不一樣
    const n = Math.max(5, Math.round((rect.w * rect.h) / 1800))
    this.streaks = Array.from({ length: n }, (_, i) => ({
      x: (i * 0.618) % 1,
      y: (i * 0.382 + 0.17) % 1,
      len: 14 + ((i * 7) % 11),
      speed: 120 + ((i * 13) % 50),
    }))
  }

  get state(): GustState {
    return gustState(this.t, this.offset)
  }

  /** 這一刻風會推到這個矩形嗎？ */
  pushes(r: Rect): boolean {
    return this.state === 'blow' && overlaps(r, this.rect)
  }

  update(dt: number) {
    this.t += dt
    const { rect: r, g } = this
    g.clear()
    const state = this.state
    if (state === 'calm') return
    const blow = state === 'blow'
    g.lineStyle(blow ? 1.6 : 1.2, blow ? 0xffffff : 0xcdeed8, blow ? 0.55 : 0.4)
    for (const s of this.streaks) {
      const len = blow ? s.len : s.len * 0.4
      const travel = this.t * s.speed * this.dir
      const x = r.x + ((((s.x * r.w + travel) % r.w) + r.w) % r.w)
      const y = r.y + s.y * r.h
      const tail = Math.min(len, this.dir > 0 ? x - r.x : r.x + r.w - x)
      g.lineBetween(x, y, x - this.dir * tail, y)
    }
  }

  destroy() {
    this.g.destroy()
  }
}

/** 燈籠：碰到就點亮（之後一直亮著），亮的時候在黑暗裡照出一圈光。 */
export class Lantern {
  readonly key: string
  readonly x: number
  readonly y: number
  lit: boolean
  private readonly view: Phaser.GameObjects.Image
  private readonly glow: Phaser.GameObjects.Image

  constructor(scene: Phaser.Scene, key: string, x: number, y: number, lit: boolean) {
    this.key = key
    this.x = x
    this.y = y
    this.lit = lit
    this.view = scene.add
      .image(x, y, W3_ITEM_ART.lantern.key)
      .setScale(1 / ART_SCALE)
      .setDepth(3)
    this.glow = scene.add
      .image(x, y, FX.glow)
      .setScale(70 / FX_SIZE)
      .setTint(0xffd98a)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(3)
    this.paint()
  }

  /** 碰撞範圍（比圖大一圈，走近就亮） */
  bounds(): Rect {
    return { x: this.x - 14, y: this.y - 16, w: 28, h: 32 }
  }

  light() {
    if (this.lit) return
    this.lit = true
    this.paint()
  }

  private paint() {
    this.view.setTint(this.lit ? 0xffffff : 0x6f6f80)
    this.glow.setVisible(this.lit)
  }

  destroy() {
    this.view.destroy()
    this.glow.destroy()
  }
}

/** 黑暗遮罩：整個畫面蓋一層黑，只在光源（玩家、亮著的燈籠）周圍挖出柔邊的洞。 */
export class Darkness {
  private static readonly RES = 2
  private readonly rt: Phaser.GameObjects.RenderTexture
  private readonly brush: Phaser.GameObjects.Image
  private readonly alpha: number

  constructor(scene: Phaser.Scene, alpha: number) {
    const k = Darkness.RES
    this.alpha = alpha
    this.rt = scene.add
      .renderTexture(SCREEN_X, SCREEN_Y, GAME_WIDTH * k, GAME_HEIGHT * k)
      .setOrigin(0)
      .setScale(1 / k)
      .setScrollFactor(0)
      .setDepth(DARK_DEPTH)
    this.brush = scene.make.image({ key: FX.glow, add: false })
  }

  /** view = 鏡頭左上角（世界座標）；lights = 光源中心（世界座標）與半徑。 */
  update(view: { x: number; y: number }, lights: { x: number; y: number; r: number }[]) {
    const k = Darkness.RES
    this.rt.clear()
    this.rt.fill(0x04060f, this.alpha)
    for (const l of lights) {
      // 光暈貼圖中心最亮、邊緣淡出；疊兩次讓中間更透
      this.brush.setOrigin(0.5).setScale((l.r * 2 * k) / FX_SIZE)
      const sx = (l.x - view.x) * k
      const sy = (l.y - view.y) * k
      this.rt.erase(this.brush, sx, sy)
      this.rt.erase(this.brush, sx, sy)
    }
  }

  destroy() {
    this.rt.destroy()
    this.brush.destroy()
  }
}
