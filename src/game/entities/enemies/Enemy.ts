import type Phaser from 'phaser'
import type { AbilityId } from '../../abilities/types'
import { ART_SCALE } from '../../art/artScale'
import { FX } from '../../art/fxTextures'
import { burst, spriteFx } from '../../systems/fx'
import type { Geometry, Rect } from '../playerLogic'
import type { Grabbable } from '../targets'
import { EnemyProjectile } from './EnemyProjectile'
import { isGround, patrolDir } from './enemyLogic'

export type DropKind = 'star' | 'fish'

/** 被攻擊範圍碰到的玩家 */
export interface PlayerHit {
  bounds: Rect
  /** 正舉著雨傘嗎？（從上方來的彈會被擋住） */
  shielded: boolean
  hurt(knockDir: 1 | -1): void
  /** 搶走能力帽（回傳能力 id，沒有能力回 null） */
  stealAbility(): AbilityId | null
}

/** 關卡提供給敵人的環境：物理群組、地形、玩家位置，以及傷害玩家 / 冰凍 / 掉落的回呼。 */
export interface EnemyContext {
  scene: Phaser.Scene
  group: Phaser.Physics.Arcade.Group
  geo: Geometry
  /** 離 from 最近的玩家（瞄準、轉身用）；沒有人站著回 null */
  nearestPlayer(from: { x: number; y: number }): Rect | null
  /** 碰到這個範圍的玩家（判定傷害用） */
  playersIn(box: Rect): PlayerHit[]
  onFreeze(bounds: Rect, texture: string, flipX: boolean): void
  onDrop(x: number, y: number, kind: DropKind): void
  /** 打中時的小演出：命中停頓 + 星星粒子（big = 大怪 / BOSS，停得更久） */
  impact(x: number, y: number, power: 'small' | 'big'): void
  /** 把新生成的敵人（例如 BOSS 丟出的小雪球）交給關卡管理 */
  addEnemy(enemy: Enemy): void
  /** 畫面晃動（尊重設定裡的「畫面晃動」開關） */
  shake(ms: number, intensity: number): void
}

export interface EnemyDef {
  texture: string
  /** 圖放大幾倍（預設 1；小頭目沿用一般敵人的圖放大） */
  scale?: number
  /** 碰撞盒大小（貼底、水平置中） */
  w: number
  h: number
  hp: number
  speed: number
  /** false = 不能套（大型 / 帶刺），套索打到扣 1 血 */
  grabbable: boolean
  abilityId?: AbilityId
  /** 被打倒時掉落什麼 */
  drop: DropKind
}

const KNOCK_TIME = 0.25
const KNOCK_SPEED = 90
const ELITE_HP = 2
const ELITE_SPEED = 1.4
const ELITE_TINT = 0xd9b0ff
const SHADOW_TINT = 0x9a80f0
/** 暗影敵人倒下時放出的霧球：慢慢飄向玩家 */
const FOG_SPEED = 48

/**
 * 敵人基底類別：巡邏（碰牆 / 懸崖 / 範圍邊界轉向）、受擊、死亡掉落、被套索抓住。
 * 子類別只需實作 behave()（每幀行為）。圖片一律朝右，往左走時翻轉。
 */
export abstract class Enemy implements Grabbable {
  alive = true
  readonly abilityId?: AbilityId

  protected readonly ctx: EnemyContext
  protected def: EnemyDef
  protected readonly sprite: Phaser.Physics.Arcade.Sprite
  protected readonly body: Phaser.Physics.Arcade.Body
  protected dir: 1 | -1 = -1
  protected held = false
  private readonly patrol: [number, number]
  /** 貼圖像素 / 世界單位 */
  private readonly texel: number
  private hp: number
  /** 精英 / 暗影版的底色；null = 原色 */
  protected tint: number | null = null
  private shadow = false
  private knock = 0
  /** 擺動動畫的相位（走越快擺越快）；每隻錯開 */
  protected sway = Math.random() * Math.PI * 2

  constructor(
    ctx: EnemyContext,
    x: number,
    feetY: number,
    def: EnemyDef,
    patrol: [number, number],
  ) {
    this.ctx = ctx
    this.def = def
    this.patrol = patrol
    this.texel = ART_SCALE / (def.scale ?? 1)
    this.abilityId = def.abilityId
    this.hp = def.hp
    const { scene } = ctx
    this.sprite = scene.physics.add
      .sprite(x, feetY, def.texture)
      .setDepth(4)
      .setScale(1 / this.texel)
    ctx.group.add(this.sprite)
    this.body = this.sprite.body as Phaser.Physics.Arcade.Body
    // 碰撞盒以貼圖像素計（會跟著 sprite 縮放）
    const [w, h] = [def.w * this.texel, def.h * this.texel]
    this.body.setSize(w, h)
    this.body.setOffset((this.sprite.width - w) / 2, this.sprite.height - h)
    this.body.setCollideWorldBounds(true)
    this.body.reset(x, feetY - this.sprite.displayHeight / 2) // 腳底對齊 feetY
  }

  /** 精英版（W6）：血量兩倍、走比較快、泛紫色。 */
  makeElite() {
    this.tint = ELITE_TINT
    this.hp *= ELITE_HP
    this.def = { ...this.def, speed: this.def.speed * ELITE_SPEED }
  }

  /** 暗影版（W7）：精英的數值、深紫色，被打倒時放出一顆慢速霧球（用套索收走就不會）。 */
  makeShadow() {
    this.makeElite()
    this.tint = SHADOW_TINT
    this.shadow = true
  }

  get grabbable() {
    return this.def.grabbable && !this.held
  }

  /** 帶刺 / 大型的套不走，但套索抽得到。 */
  get lassoDamage() {
    return this.def.grabbable ? 0 : 1
  }

  /** 碰到玩家會造成傷害嗎？ */
  get harmful() {
    return this.alive && !this.held
  }

  bounds(): Rect {
    const b = this.body
    return { x: b.position.x, y: b.position.y, w: b.width, h: b.height }
  }

  update(dt: number) {
    if (!this.alive || this.held) return
    this.knock = Math.max(0, this.knock - dt)
    if (this.knock <= 0) this.behave(dt)
    this.sprite.setFlipX(this.dir < 0)
    this.sway += dt * (3 + Math.abs(this.body.velocity.x) * 0.25)
  }

  /**
   * 畫之前擺出姿勢（走路搖擺、呼吸、被打中壓扁），畫完由 endPose 還原。
   * 碰撞盒會跟著 sprite 縮放，所以只能在繪製的瞬間改。
   */
  beginPose() {
    if (!this.alive) return
    const s = this.sprite
    // 受擊閃白、蓄力變色之後會清掉色調，這裡每幀補回精英 / 暗影的底色
    if (this.tint !== null && !s.isTinted) s.setTint(this.tint)
    const moving = Math.min(1, Math.abs(this.body.velocity.x) / 20)
    const hit = this.knock / KNOCK_TIME
    const squash = Math.sin(this.sway * 2) * 0.035 - hit * 0.22
    s.setScale((1 - squash) / this.texel, (1 + squash) / this.texel)
    s.y += (s.height / this.texel / 2) * -squash // 腳底不動
    s.angle = this.held ? Math.sin(this.sway) * 8 : Math.sin(this.sway) * 5 * moving
  }

  endPose() {
    if (!this.alive) return
    const s = this.sprite
    s.y += (s.height / this.texel / 2) * (s.scaleY * this.texel - 1)
    s.setScale(1 / this.texel)
    s.angle = 0
  }

  protected abstract behave(dt: number): void

  /** 在巡邏範圍內來回走；碰牆或前方是懸崖就轉向。 */
  protected patrolWalk(speed = this.def.speed) {
    const b = this.body
    const ahead = b.center.x + this.dir * (b.halfWidth + 3)
    this.dir = patrolDir({
      dir: this.dir,
      cx: b.center.x,
      patrol: this.patrol,
      blocked: this.dir > 0 ? b.blocked.right : b.blocked.left,
      groundAhead: !b.blocked.down || isGround(this.ctx.geo, ahead, b.bottom + 3),
    })
    b.velocity.x = this.dir * speed
  }

  damage(amount: number, knockDir: 1 | -1) {
    if (!this.alive) return
    this.hp -= amount
    this.knock = KNOCK_TIME
    this.body.velocity.x = knockDir * KNOCK_SPEED
    this.body.velocity.y = -80
    this.sprite.setTintFill(0xffffff)
    this.ctx.scene.time.delayedCall(80, () => this.alive && this.sprite.clearTint())
    this.ctx.impact(this.sprite.x, this.sprite.y, 'small')
    if (this.hp <= 0) this.die()
  }

  /** 直接擺到 (x, 腳底 feetY)：body.reset 不會算碰撞盒的偏移，要從圖片重新對齊。 */
  protected place(x: number, feetY: number) {
    const b = this.body
    b.reset(x, feetY - this.sprite.displayHeight / 2)
    b.updateFromGameObject()
    b.prev.copy(b.position)
    b.prevFrame.copy(b.position)
  }

  /** 冰凍：原地變成冰塊（不掉落東西）。 */
  freeze() {
    if (!this.alive) return
    this.ctx.onFreeze(this.bounds(), this.def.texture, this.dir < 0)
    this.destroy()
  }

  hold(x: number, y: number) {
    if (!this.held) {
      this.held = true
      this.body.enable = false
    }
    this.sprite.setPosition(x, y)
  }

  release() {
    if (!this.held) return
    this.held = false
    this.body.enable = true
    this.body.reset(this.sprite.x, this.sprite.y)
  }

  /** 被收進帽子（吃掉，不掉落）。 */
  consume() {
    this.destroy()
  }

  private die() {
    const { x, y } = this.sprite
    const { scene } = this.ctx
    this.destroy()
    this.ctx.onDrop(x, y, this.def.drop)
    if (this.shadow) this.releaseFog(x, y)
    burst(scene, x, y, { count: 7, colors: [0xffffff, 0xd8f4ff, 0xffd96b], spread: 26, star: true })
    spriteFx(scene, FX.puff, { x, y, size: 26, grow: 1.7, life: 0.32 })
  }

  private releaseFog(x: number, y: number) {
    const p = this.ctx.nearestPlayer({ x, y })
    if (!p) return
    const angle = Math.atan2(p.y + p.h / 2 - y, p.x + p.w / 2 - x)
    new EnemyProjectile(this.ctx, {
      x,
      y,
      vx: Math.cos(angle) * FOG_SPEED,
      vy: Math.sin(angle) * FOG_SPEED,
      gravity: 0,
      radius: 5,
      color: 0x9a6ad8,
      stroke: 0x2b1c3f,
      life: 3,
    })
  }

  destroy() {
    if (!this.alive) return
    this.alive = false
    this.sprite.destroy()
  }
}
