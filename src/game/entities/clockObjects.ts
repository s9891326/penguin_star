import type Phaser from 'phaser'
import { gateOpen, gearProgress, tickTimer } from '../systems/clock'
import { burst } from '../systems/fx'
import { overlaps } from './playerLogic'
import type { Geometry, Rect, SolidRect } from './playerLogic'

/**
 * W5 雲端鐘塔的機關：
 *   GearPlatform  齒輪平台：沿一條線來回移動的單向板，兩端各停一下，站上去就被載著走
 *   TimeSwitch    時間開關：踩到就讓同 id 的時間閘門開一段時間（不需要任何能力）
 *   TimeGate      時間閘門：平常擋路，開關倒數期間打開；門裡有人不會關
 * 外觀是簡單形狀補位。TODO: 換成 Gemini 圖（見 docs/ART_PROMPTS.md §21）
 */

const OUTLINE = 0x3a2a20
const BRASS = 0xd9a05b
const BRASS_DARK = 0xa8742f
export const GEAR_PLATFORM_H = 8

/** 在 (x, y) 畫一個半徑 r 的小齒輪（angle = 轉到哪）。 */
function cog(g: Phaser.GameObjects.Graphics, x: number, y: number, r: number, angle: number) {
  g.fillStyle(BRASS, 1)
  g.lineStyle(1.5, OUTLINE, 1)
  for (let i = 0; i < 6; i++) {
    const a = angle + (i / 6) * Math.PI * 2
    g.fillRect(x + Math.cos(a) * r - 1.5, y + Math.sin(a) * r - 1.5, 3, 3)
  }
  g.fillCircle(x, y, r * 0.8)
  g.strokeCircle(x, y, r * 0.8)
  g.fillStyle(OUTLINE, 1)
  g.fillCircle(x, y, 1.5)
}

// ───────────────────────── 齒輪平台 ─────────────────────────

export class GearPlatform {
  readonly body: Phaser.Physics.Arcade.Body
  private readonly box: Phaser.GameObjects.Rectangle
  private readonly gfx: Phaser.GameObjects.Graphics
  private readonly start: Rect
  private readonly dx: number
  private readonly dy: number
  private readonly phase: number
  private wheels?: Phaser.GameObjects.Graphics
  private spin = 0

  /** rect = 起點的平台；dx / dy = 走到另一端的距離（px）。platforms = 玩家站得上去的單向平台群組（只擋上方）。 */
  constructor(
    scene: Phaser.Scene,
    spec: { rect: Rect; dx: number; dy: number; phase: number },
    platforms: Phaser.GameObjects.Group,
  ) {
    const { rect } = spec
    this.start = { x: rect.x, y: rect.y, w: rect.w, h: GEAR_PLATFORM_H }
    this.dx = spec.dx
    this.dy = spec.dy
    this.phase = spec.phase
    this.box = scene.add
      .rectangle(rect.x + rect.w / 2, rect.y + GEAR_PLATFORM_H / 2, rect.w, GEAR_PLATFORM_H, BRASS)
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
    this.drawTrack()
  }

  /** 平台目前的範圍（世界座標）。 */
  bounds(): Rect {
    return { x: this.body.x, y: this.body.y, w: this.start.w, h: GEAR_PLATFORM_H }
  }

  /** 這個矩形是否正站在平台上（腳底貼著板面）。 */
  carries(player: Rect): boolean {
    const top = this.body.y
    return (
      player.y + player.h >= top - 2 &&
      player.y + player.h <= top + 4 &&
      player.x < this.body.x + this.start.w &&
      player.x + player.w > this.body.x
    )
  }

  /** t = 關卡經過的秒數。用速度把平台帶到該去的位置，站在上面的人由 Arcade 帶著走。 */
  update(dt: number, t: number) {
    const dist = Math.hypot(this.dx, this.dy)
    const p = gearProgress(t, dist, this.phase)
    const tx = this.start.x + this.dx * p
    const ty = this.start.y + this.dy * p
    if (dt > 0) this.body.setVelocity((tx - this.body.x) / dt, (ty - this.body.y) / dt)
    this.spin += dt * (this.body.velocity.length() > 1 ? 4 : 0)
    this.drawGears()
  }

  /** 軌道：起點到終點一條淡淡的虛線，兩端各一個固定的小齒輪。 */
  private drawTrack() {
    const { x, y, w } = this.start
    const g = this.gfx
    const x1 = x + w / 2
    const y1 = y + GEAR_PLATFORM_H / 2
    const x2 = x1 + this.dx
    const y2 = y1 + this.dy
    const steps = Math.max(2, Math.floor(Math.hypot(this.dx, this.dy) / 8))
    g.fillStyle(BRASS_DARK, 0.5)
    for (let i = 0; i <= steps; i++)
      g.fillRect(x1 + ((x2 - x1) * i) / steps - 1, y1 + ((y2 - y1) * i) / steps - 1, 2, 2)
    cog(g, x1, y1, 5, 0)
    cog(g, x2, y2, 5, 0.4)
  }

  private drawGears() {
    // 平台底下兩個轉動的小齒輪（直接畫在每幀重置的覆蓋層上）
    if (!this.wheels) this.wheels = this.box.scene.add.graphics().setDepth(4)
    const g = this.wheels
    g.clear()
    const { x, y } = this.bounds()
    cog(g, x + 6, y + GEAR_PLATFORM_H + 1, 4, this.spin)
    cog(g, x + this.start.w - 6, y + GEAR_PLATFORM_H + 1, 4, -this.spin)
  }

  destroy() {
    this.box.destroy()
    this.gfx.destroy()
    this.wheels?.destroy()
  }
}

// ───────────────────────── 時間開關 ─────────────────────────

export class TimeSwitch {
  readonly key: string
  readonly id: string
  /** 剩幾秒 */
  left = 0
  private readonly secs: number
  private readonly rect: Rect
  private readonly scene: Phaser.Scene
  private readonly gfx: Phaser.GameObjects.Graphics

  constructor(scene: Phaser.Scene, spec: { key: string; id: string; secs: number; rect: Rect }) {
    this.scene = scene
    this.key = spec.key
    this.id = spec.id
    this.secs = spec.secs
    this.rect = spec.rect
    this.gfx = scene.add.graphics().setDepth(3)
    this.draw()
  }

  bounds(): Rect {
    return this.rect
  }

  /** 玩家踩到（每次踩到都重新倒數）。 */
  press() {
    const { x, y, w, h } = this.rect
    if (this.left <= 0)
      burst(this.scene, x + w / 2, y + h / 2, {
        count: 8,
        colors: [0xffe58a, 0xffffff, 0xd9a05b],
        spread: 22,
        star: true,
      })
    this.left = this.secs
  }

  reset() {
    this.left = 0
    this.draw()
  }

  update(dt: number) {
    const before = this.left
    this.left = tickTimer(this.left, dt)
    if (before > 0 || this.left > 0) this.draw()
  }

  private draw() {
    const { x, y, w, h } = this.rect
    const g = this.gfx
    const active = this.left > 0
    g.clear()
    g.lineStyle(2, OUTLINE)
    g.fillStyle(0x6b6f86, 1) // 底座
    g.fillRect(x, y + h - 5, w, 5)
    g.strokeRect(x, y + h - 5, w, 5)
    g.fillStyle(active ? 0x6fd67a : 0xe2574c, 1) // 按鈕（踩下去會變矮）
    const top = active ? y + h - 8 : y + h - 11
    g.fillRoundedRect(x + 2, top, w - 4, y + h - 5 - top, 3)
    g.strokeRoundedRect(x + 2, top, w - 4, y + h - 5 - top, 3)
    if (active) {
      // 倒數圓環：繞著按鈕上方
      const frac = this.left / this.secs
      g.lineStyle(3, 0xffe58a, 1)
      g.beginPath()
      g.arc(x + w / 2, y + h - 18, 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac)
      g.strokePath()
    }
  }

  destroy() {
    this.gfx.destroy()
  }
}

// ───────────────────────── 時間閘門 ─────────────────────────

export class TimeGate {
  readonly key: string
  readonly id: string
  open = false
  private readonly rect: Rect
  private readonly geo: Geometry
  private readonly solid: SolidRect
  private readonly body: Phaser.GameObjects.Rectangle
  private readonly gfx: Phaser.GameObjects.Graphics
  private blink = 0

  constructor(
    scene: Phaser.Scene,
    spec: { key: string; id: string; rect: Rect },
    geo: Geometry,
    solids: Phaser.GameObjects.Group,
  ) {
    this.key = spec.key
    this.id = spec.id
    this.rect = spec.rect
    this.geo = geo
    this.solid = { ...spec.rect, surface: 'snow' }
    geo.solids.push(this.solid)
    const { x, y, w, h } = spec.rect
    this.body = scene.add.rectangle(x + w / 2, y + h / 2, w, h).setVisible(false)
    scene.physics.add.existing(this.body, true)
    solids.add(this.body)
    this.gfx = scene.add.graphics().setDepth(3)
    this.draw(1)
  }

  /** timeLeft = 同 id 的開關剩幾秒；player = 玩家的範圍（門裡有人就先不關）。 */
  update(timeLeft: number, player: Rect | null) {
    const blocked = player !== null && overlaps(this.rect, player)
    const next = gateOpen(timeLeft, this.open, blocked)
    if (next !== this.open) this.setOpen(next)
    this.blink += 1
    // 快要關了：閃爍提醒
    const warn = this.open && timeLeft > 0 && timeLeft < 2
    this.draw(this.open ? (warn && Math.floor(this.blink / 6) % 2 ? 0.7 : 0.25) : 1)
  }

  private setOpen(open: boolean) {
    this.open = open
    const body = this.body.body as Phaser.Physics.Arcade.StaticBody
    body.enable = !open
    const i = this.geo.solids.indexOf(this.solid)
    if (open && i >= 0) this.geo.solids.splice(i, 1)
    if (!open && i < 0) this.geo.solids.push(this.solid)
  }

  private draw(alpha: number) {
    const { x, y, w, h } = this.rect
    const g = this.gfx
    g.clear()
    g.setAlpha(alpha)
    g.fillStyle(this.open ? 0x8fd6a0 : BRASS, 1)
    g.lineStyle(2, OUTLINE, 1)
    g.fillRect(x, y, w, h)
    g.strokeRect(x, y, w, h)
    // 直條欄杆 + 中間一個小鐘面
    g.lineStyle(1.5, OUTLINE, 0.8)
    for (let xx = x + 4; xx < x + w - 2; xx += 6) g.lineBetween(xx, y + 2, xx, y + h - 2)
    const cx = x + w / 2
    const cy = y + h / 2
    g.fillStyle(0xfff6dc, 1)
    g.fillCircle(cx, cy, 6)
    g.lineStyle(1.5, OUTLINE, 1)
    g.strokeCircle(cx, cy, 6)
    g.lineBetween(cx, cy, cx, cy - 4)
    g.lineBetween(cx, cy, cx + 3, cy)
  }

  destroy() {
    this.body.destroy()
    this.gfx.destroy()
    const i = this.geo.solids.indexOf(this.solid)
    if (i >= 0) this.geo.solids.splice(i, 1)
  }
}
