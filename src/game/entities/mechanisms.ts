import type Phaser from 'phaser'
import { burst } from '../systems/fx'
import { EnemyProjectile } from './enemies/EnemyProjectile'
import type { EnemyContext } from './enemies/Enemy'
import type { Geometry, Rect, SolidRect } from './playerLogic'
import type { HitTarget, Interaction } from './targets'

/**
 * P9 的關卡機關（每個能力至少一個互動）：
 *   Barrier   擋路的牆：木樁（工地帽重擊）、裂牆（炸彈爆炸）、閘門（電力 / 標靶開關打開）
 *   PowerSwitch 電力開關（雷電）/ 標靶開關（神槍手）：啟動後打開同 id 的閘門
 *   Fan       風扇（旋風帽吹動）：啟動一小段時間，產生一道往上的氣流
 *   RockFall  落石區（雨傘帽擋住）：定時從上方掉石頭
 * 外觀是簡單形狀補位。TODO: 換成 Gemini 圖（見 docs/ART_PROMPTS.md §10）
 */

const OUTLINE = 0x3a2a20

// ───────────────────────── 擋路的牆 ─────────────────────────

export type BarrierKind = 'stake' | 'cracked_wall' | 'gate'

const BARRIER_LOOK: Record<
  BarrierKind,
  { needs: Interaction | null; fill: number; debris: number[] }
> = {
  stake: { needs: 'smash', fill: 0xa86b3c, debris: [0xa86b3c, 0x7a5230, 0xe8c9a0] },
  cracked_wall: { needs: 'blast', fill: 0xb8c4d0, debris: [0xb8c4d0, 0x8c9bb0, 0xe8eef6] },
  gate: { needs: null, fill: 0x6b6f86, debris: [0x6b6f86, 0xd9dbe6] },
}

/** 實心障礙：只有對應的能力打得壞（gate 要等開關）。壞掉後從碰撞幾何與物理群組移除。 */
export class Barrier implements HitTarget {
  alive = true
  /** 關卡內唯一的鍵（壞掉後同一輪不再出現） */
  readonly key: string
  readonly kind: BarrierKind
  /** gate 對應的開關 id */
  readonly id?: string
  private readonly rect: Rect
  private readonly scene: Phaser.Scene
  private readonly geo: Geometry
  private readonly solid: SolidRect
  private readonly body: Phaser.GameObjects.Rectangle
  private readonly views: Phaser.GameObjects.GameObject[] = []

  constructor(
    scene: Phaser.Scene,
    key: string,
    rect: Rect,
    kind: BarrierKind,
    geo: Geometry,
    solids: Phaser.GameObjects.Group,
    id?: string,
  ) {
    this.key = key
    this.kind = kind
    this.id = id
    this.rect = rect
    this.scene = scene
    this.geo = geo
    this.solid = { ...rect, surface: 'snow' }
    geo.solids.push(this.solid)

    this.body = scene.add.rectangle(rect.x + rect.w / 2, rect.y + rect.h / 2, rect.w, rect.h)
    this.body.setVisible(false)
    scene.physics.add.existing(this.body, true)
    solids.add(this.body)
    this.draw()
  }

  private draw() {
    const { x, y, w, h } = this.rect
    const look = BARRIER_LOOK[this.kind]
    const add = <T extends Phaser.GameObjects.GameObject>(o: T) => {
      this.views.push(o)
      return o
    }
    add(
      this.scene.add
        .rectangle(x + w / 2, y + h / 2, w, h, look.fill)
        .setStrokeStyle(2, OUTLINE)
        .setDepth(2),
    )
    const g = add(this.scene.add.graphics().setDepth(3))
    g.lineStyle(2, OUTLINE, 0.8)
    if (this.kind === 'stake') {
      // 木紋：橫向年輪線
      for (let yy = y + 8; yy < y + h - 2; yy += 10) g.lineBetween(x + 3, yy, x + w - 3, yy)
    } else if (this.kind === 'cracked_wall') {
      // 裂痕
      g.beginPath()
      g.moveTo(x + w * 0.5, y + 2)
      g.lineTo(x + w * 0.3, y + h * 0.3)
      g.lineTo(x + w * 0.6, y + h * 0.5)
      g.lineTo(x + w * 0.35, y + h * 0.8)
      g.lineTo(x + w * 0.45, y + h - 2)
      g.strokePath()
    } else {
      // 閘門：直條欄杆
      for (let xx = x + 4; xx < x + w; xx += 6) g.lineBetween(xx, y + 2, xx, y + h - 2)
    }
  }

  bounds(): Rect {
    return this.rect
  }

  /** 一般傷害打不壞，要對的能力（interact）。 */
  damage() {}

  interact(kind: Interaction) {
    if (kind === BARRIER_LOOK[this.kind].needs) this.destroy(true)
  }

  /** 開關啟動：閘門打開。 */
  open() {
    this.destroy(true)
  }

  destroy(effect = false) {
    if (!this.alive) return
    this.alive = false
    if (effect)
      burst(this.scene, this.rect.x + this.rect.w / 2, this.rect.y + this.rect.h / 2, {
        count: 12,
        colors: BARRIER_LOOK[this.kind].debris,
        spread: Math.max(24, Math.min(this.rect.w, this.rect.h)),
        radius: 3,
        life: 0.5,
      })
    const i = this.geo.solids.indexOf(this.solid)
    if (i >= 0) this.geo.solids.splice(i, 1)
    this.body.destroy()
    for (const v of this.views) v.destroy()
  }
}

// ───────────────────────── 開關 ─────────────────────────

export type SwitchNeeds = 'zap' | 'cork'

/** 電力開關（雷電放電）／標靶開關（軟木塞命中）。啟動後呼叫 onTrigger，由關卡打開同 id 的閘門。 */
export class PowerSwitch implements HitTarget {
  readonly alive = true
  readonly key: string
  readonly id: string
  active: boolean
  private readonly rect: Rect
  private readonly needs: SwitchNeeds
  private readonly onTrigger: (sw: PowerSwitch) => void
  private readonly scene: Phaser.Scene
  private readonly gfx: Phaser.GameObjects.Graphics

  constructor(
    scene: Phaser.Scene,
    spec: { key: string; id: string; needs: SwitchNeeds; rect: Rect },
    active: boolean,
    onTrigger: (sw: PowerSwitch) => void,
  ) {
    this.scene = scene
    this.key = spec.key
    this.id = spec.id
    this.needs = spec.needs
    this.rect = spec.rect
    this.active = active
    this.onTrigger = onTrigger
    this.gfx = scene.add.graphics().setDepth(3)
    this.draw()
  }

  bounds(): Rect {
    return this.rect
  }

  damage() {}

  interact(kind: Interaction) {
    if (kind !== this.needs || this.active) return
    this.active = true
    this.draw()
    const { x, y, w, h } = this.rect
    burst(this.scene, x + w / 2, y + h / 2, {
      count: 8,
      colors: [0x9ff0a0, 0xffffff, 0xfff06a],
      spread: 22,
      star: true,
    })
    this.onTrigger(this)
  }

  private draw() {
    const { x, y, w, h } = this.rect
    const g = this.gfx
    g.clear()
    g.lineStyle(2, OUTLINE)
    if (this.needs === 'zap') {
      // 電力開關：方形面板 + 閃電
      g.fillStyle(this.active ? 0x6fd67a : 0x4a4d5e, 1)
      g.fillRect(x, y, w, h)
      g.strokeRect(x, y, w, h)
      g.fillStyle(this.active ? 0xffffff : 0xfff06a, 1)
      const cx = x + w / 2
      const cy = y + h / 2
      g.fillPoints(
        [
          { x: cx + 2, y: cy - 8 },
          { x: cx - 5, y: cy + 1 },
          { x: cx, y: cy + 1 },
          { x: cx - 2, y: cy + 8 },
          { x: cx + 5, y: cy - 2 },
          { x: cx, y: cy - 2 },
        ],
        true,
      )
    } else {
      // 標靶開關：圓形靶
      const cx = x + w / 2
      const cy = y + h / 2
      const r = Math.min(w, h) / 2
      g.fillStyle(this.active ? 0x6fd67a : 0xffffff, 1)
      g.fillCircle(cx, cy, r)
      g.strokeCircle(cx, cy, r)
      g.fillStyle(this.active ? 0x3fa24c : 0xe2574c, 1)
      g.fillCircle(cx, cy, r * 0.6)
      g.fillStyle(this.active ? 0x6fd67a : 0xffffff, 1)
      g.fillCircle(cx, cy, r * 0.25)
    }
  }
}

// ───────────────────────── 風扇 ─────────────────────────

const FAN_TIME = 7
const FAN_BASE_H = 16
/** 氣流把玩家往上推的速度（px/s） */
export const FAN_LIFT = 130

/** 風扇：旋風帽吹過就轉動一小段時間，在上方的氣流柱裡玩家會被往上推。rect = 氣流柱，風扇在最底下一格。 */
export class Fan implements HitTarget {
  readonly alive = true
  private left = 0
  private spin = 0
  private fx = 0
  private readonly zone: Rect
  private readonly base: Rect
  private readonly scene: Phaser.Scene
  private readonly gfx: Phaser.GameObjects.Graphics

  constructor(scene: Phaser.Scene, rect: Rect) {
    this.scene = scene
    this.zone = rect
    this.base = { x: rect.x, y: rect.y + rect.h - FAN_BASE_H, w: rect.w, h: FAN_BASE_H }
    this.gfx = scene.add.graphics().setDepth(3)
    this.draw()
  }

  get active() {
    return this.left > 0
  }

  /** 打得到的是底座（旋風要吹到它）。 */
  bounds(): Rect {
    return this.base
  }

  damage() {}

  interact(kind: Interaction) {
    if (kind === 'gust') this.left = FAN_TIME
  }

  /** 玩家在氣流裡嗎？ */
  lifts(player: Rect): boolean {
    return (
      this.active &&
      player.x < this.zone.x + this.zone.w &&
      player.x + player.w > this.zone.x &&
      player.y < this.zone.y + this.zone.h &&
      player.y + player.h > this.zone.y
    )
  }

  update(dt: number) {
    if (this.left > 0) {
      this.left = Math.max(0, this.left - dt)
      this.spin += dt * 18
      this.fx -= dt
      if (this.fx <= 0) {
        this.fx = 0.08
        const x = this.zone.x + 4 + Math.random() * (this.zone.w - 8)
        const dot = this.scene.add.circle(x, this.base.y, 2, 0xe8fbff, 0.8).setDepth(2)
        this.scene.tweens.add({
          targets: dot,
          y: this.zone.y,
          alpha: 0,
          duration: 700,
          onComplete: () => dot.destroy(),
        })
      }
    }
    this.draw()
  }

  private draw() {
    const { x, y, w, h } = this.base
    const g = this.gfx
    g.clear()
    g.lineStyle(2, OUTLINE)
    g.fillStyle(this.active ? 0x7fd6c2 : 0x8c9bb0, 1)
    g.fillRect(x, y + h / 2, w, h / 2)
    g.strokeRect(x, y + h / 2, w, h / 2)
    // 葉片：轉動時長度隨角度變化
    const cx = x + w / 2
    const blade = (w / 2 - 2) * Math.abs(Math.cos(this.spin))
    g.lineStyle(3, OUTLINE)
    g.lineBetween(cx - blade, y + 4, cx + blade, y + 4)
    g.lineStyle(2, this.active ? 0xffffff : 0xdce6f0)
    g.lineBetween(cx - blade, y + 4, cx + blade, y + 4)
  }
}

// ───────────────────────── 落石區 ─────────────────────────

const ROCK_INTERVAL = 2.4
const ROCK_WARN = 0.55

/** 落石區：從矩形頂端定時掉下石頭（先有一陣灰塵預告）。舉著雨傘可以擋住。 */
export class RockFall {
  private timer = ROCK_INTERVAL * 0.5
  private warning: { x: number; left: number } | null = null
  private readonly ctx: EnemyContext
  private readonly rect: Rect

  constructor(ctx: EnemyContext, rect: Rect) {
    this.ctx = ctx
    this.rect = rect
  }

  update(dt: number) {
    const { rect, ctx } = this
    if (this.warning) {
      this.warning.left -= dt
      if (this.warning.left <= 0) {
        new EnemyProjectile(ctx, {
          x: this.warning.x,
          y: rect.y + 4,
          vx: 0,
          vy: 0,
          gravity: 520,
          radius: 6,
          color: 0x9a8f86,
          stroke: 0x4a4038,
          life: 3,
        })
        this.warning = null
      }
      return
    }
    this.timer -= dt
    if (this.timer > 0) return
    this.timer = ROCK_INTERVAL
    const x = rect.x + 8 + Math.random() * (rect.w - 16)
    this.warning = { x, left: ROCK_WARN }
    burst(ctx.scene, x, rect.y + 6, {
      count: 6,
      colors: [0xb8a898, 0x8c8077],
      spread: 12,
      radius: 2,
      life: ROCK_WARN,
    })
  }
}
