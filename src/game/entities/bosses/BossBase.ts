import type Phaser from 'phaser'
import { useSessionStore } from '../../../store/sessionStore'
import { sfx } from '../../systems/audio'
import { burst } from '../../systems/fx'
import { Enemy } from '../enemies/Enemy'
import type { EnemyContext, EnemyDef } from '../enemies/Enemy'
import { EnemyProjectile } from '../enemies/EnemyProjectile'
import type { Rect } from '../playerLogic'
import { bossPhase } from './bossLogic'
import type { BossPhase } from './bossLogic'

/** BOSS 看得到的關卡環境：比一般敵人多了場地範圍與「被打倒」的通知。 */
export interface BossContext extends EnemyContext {
  /** 場地（鏡頭看得到的範圍，世界座標）：冰柱從上緣落下，滾球在左右牆之間滾 */
  arena: Rect
  /** 被打倒、演出結束後呼叫（關卡在這裡掉出極光碎片） */
  onDefeated(x: number, y: number): void
  /** 第一個站著的玩家（暗影藍企鵝模仿的對象，不會隨距離換人） */
  leadPlayer(): Rect | null
  /** 掉出一頂可撿回的能力帽 */
  dropHat(abilityId: string, x: number, y: number, vx: number): void
}

export interface BossSpec {
  name: string
  maxHp: number
}

/** 彈的外觀 */
export interface ShotLook {
  radius: number
  color: number
  stroke: number
}

const SHOCK_SPEED = 150
const LOB_GRAVITY = 520
/** 落點預告：先在地上閃這麼久才掉下來 */
const STRIKE_WARN = 0.7

/** 被打中後的無敵時間（避免一發星星連吃兩次傷害）。 */
const HURT_INVULN = 0.5
const DYING_TIME = 1.5

/**
 * BOSS 基底類別：入場演出、血條（寫進 sessionStore 給 React 顯示）、階段切換、
 * 受擊（無擊退、短暫無敵）、擊敗演出。子類別實作 tick()（每幀招式狀態機）與 onPhase()。
 * BOSS 不能套（def.grabbable = false），套索打到扣 1 血；也會丟出可以套的小東西（見 SnowBear）。
 */
export abstract class BossBase extends Enemy {
  protected bossHp: number
  protected phase: BossPhase = 1
  protected invuln = 0
  /** 入場演出中：不受傷害、不傷人 */
  protected intro = true
  protected readonly bossCtx: BossContext
  protected readonly spec: BossSpec
  private dying = 0
  private dyingBurst = 0
  private defeated = false
  /** 排好時間、還沒發生的招式片段（連發、第二波） */
  private queue: { left: number; run: () => void }[] = []
  /** 地上 / 空中的預告記號 */
  private marks: Phaser.GameObjects.Shape[] = []

  constructor(ctx: BossContext, x: number, feetY: number, def: EnemyDef, spec: BossSpec) {
    super(ctx, x, feetY, def, [x, x])
    this.bossCtx = ctx
    this.spec = spec
    this.bossHp = spec.maxHp
    this.publish(true)
  }

  get harmful() {
    return this.alive && !this.intro && this.dying <= 0
  }

  /** 套索抽一下 1 傷害；入場、消失、倒下時穿過去。 */
  get lassoDamage() {
    return this.harmful ? 1 : 0
  }

  /** BOSS 不會被冰凍、吸收，也沒有一般敵人的巡邏。 */
  protected behave() {}

  update(dt: number) {
    if (!this.alive) return
    this.invuln = Math.max(0, this.invuln - dt)
    if (this.dying > 0) return this.tickDying(dt)
    this.tick(dt)
    for (const q of this.queue) q.left -= dt
    const due = this.queue.filter((q) => q.left <= 0)
    this.queue = this.queue.filter((q) => q.left > 0)
    for (const q of due) q.run()
    for (const m of this.marks) m.setAlpha(Math.floor(this.sway * 5) % 2 ? 0.35 : 0.9)
    this.sway += dt * (2 + Math.abs(this.body.velocity.x) * 0.08)
    this.sprite.setFlipX(this.dir < 0)
  }

  protected abstract tick(dt: number): void
  /** 進入第二階段（變快、加招）時呼叫一次。 */
  protected abstract onPhase(phase: BossPhase): void

  /** 入場演出結束，正式開打。 */
  protected endIntro() {
    this.intro = false
    this.publish(false)
  }

  damage(amount: number) {
    if (!this.alive || this.intro || this.dying > 0 || this.invuln > 0) return
    this.bossHp = Math.max(0, this.bossHp - amount)
    this.invuln = HURT_INVULN
    sfx('bossHit')
    this.sprite.setTintFill(0xffffff)
    this.bossCtx.scene.time.delayedCall(90, () => this.alive && this.sprite.clearTint())
    this.bossCtx.impact(this.body.center.x, this.body.center.y, 'big')
    this.publish(false)
    if (this.bossHp <= 0) return this.startDying()
    const phase = bossPhase(this.bossHp, this.spec.maxHp)
    if (phase !== this.phase) {
      this.phase = phase
      this.bossCtx.shake(350, 0.01)
      this.onPhase(phase)
    }
  }

  /** BOSS 不會被冰凍（冰息當一般傷害處理）。 */
  freeze() {
    this.damage(1)
  }

  private startDying() {
    this.dying = DYING_TIME
    sfx('bossBoom')
    this.dyingBurst = 0
    this.body.velocity.x = 0
    this.bossCtx.shake(600, 0.012)
    this.cancelMoves()
    this.onDefeat()
  }

  /** 開始擊敗演出時呼叫：子類別在這裡清掉自己放出來的東西。 */
  protected onDefeat() {}

  private tickDying(dt: number) {
    this.dying -= dt
    this.body.velocity.x = 0
    this.sprite.setAlpha(Math.floor(this.dying * 12) % 2 ? 0.4 : 1)
    this.dyingBurst -= dt
    if (this.dyingBurst <= 0) {
      this.dyingBurst = 0.12
      const b = this.bounds()
      burst(this.bossCtx.scene, b.x + Math.random() * b.w, b.y + Math.random() * b.h, {
        count: 5,
        colors: [0xffffff, 0xd8f4ff, 0xffd96b],
        star: true,
        spread: 30,
      })
    }
    if (this.dying <= 0 && !this.defeated) {
      this.defeated = true
      const { x, y } = this.sprite
      this.bossCtx.onDefeated(x, y)
      this.destroy()
    }
  }

  destroy() {
    this.cancelMoves()
    super.destroy()
  }

  private cancelMoves() {
    this.queue = []
    this.clearMarks()
  }

  // ───────────── 招式共用的零件 ─────────────

  /** seconds 秒後執行；被打倒或重生時自動取消。 */
  protected later(seconds: number, run: () => void) {
    this.queue.push({ left: seconds, run })
  }

  /** 離最近玩家的水平距離（沒有人站著 = 0）。 */
  protected playerDx() {
    const p = this.bossCtx.nearestPlayer(this.body.center)
    return p ? p.x + p.w / 2 - this.body.center.x : 0
  }

  /** 橫貫場地的預告線（衝撞用）；clearMarks() 收掉。 */
  protected markLine(y: number) {
    const { arena, scene } = this.bossCtx
    this.marks.push(
      scene.add.rectangle(arena.x + arena.w / 2, y, arena.w - 32, 6, 0xff7a7a, 0.6).setDepth(5),
    )
  }

  protected clearMarks() {
    for (const m of this.marks) m.destroy()
    this.marks = []
  }

  /** 朝玩家跳過去，maxVx 是水平速度上限。 */
  protected leapAtPlayer(velocity: number, maxVx: number) {
    const airtime = (2 * velocity) / this.bossCtx.scene.physics.world.gravity.y
    const vx = Math.max(-maxVx, Math.min(maxVx, this.playerDx() / airtime))
    this.body.setVelocity(vx, -velocity)
  }

  /** 落地震波：左右各一道貼著地面跑出去，跳過去就躲得開。 */
  protected shockwaves(floorY: number, look: ShotLook) {
    for (const dir of [1, -1])
      this.shoot(this.body.center.x + dir * 20, floorY - look.radius, {
        vx: dir * SHOCK_SPEED,
        vy: 0,
        look,
      })
  }

  /** 拋物線丟到 targetX 的地面。 */
  protected lob(targetX: number, floorY: number, look: ShotLook, airtime = 1) {
    const x = this.body.center.x + this.dir * 20
    const y = this.body.top + 6
    this.shoot(x, y, {
      vx: (targetX - x) / airtime,
      vy: (floorY - 8 - y) / airtime - (LOB_GRAVITY * airtime) / 2,
      gravity: LOB_GRAVITY,
      look,
    })
  }

  /** 落點預告：x 的地上先閃紅圈，再從畫面上緣掉下一顆。 */
  protected strike(x: number, floorY: number, look: ShotLook) {
    const { arena, scene } = this.bossCtx
    const mark = scene.add
      .ellipse(x, floorY - 1, look.radius * 2 + 10, 6, 0xe2574c)
      .setStrokeStyle(1.5, 0x3a2a20)
      .setDepth(5)
    this.marks.push(mark)
    this.later(STRIKE_WARN, () => {
      this.marks = this.marks.filter((m) => m !== mark)
      mark.destroy()
      this.shoot(x, arena.y + 6, { vx: 0, vy: 160, gravity: 420, look })
    })
  }

  protected shoot(
    x: number,
    y: number,
    shot: { vx: number; vy: number; gravity?: number; look: ShotLook },
  ) {
    const { vx, vy, gravity = 0, look } = shot
    new EnemyProjectile(this.bossCtx, { x, y, vx, vy, gravity, ...look, life: 5 })
  }

  protected publish(banner: boolean) {
    useSessionStore
      .getState()
      .setBoss({ name: this.spec.name, hp: this.bossHp, maxHp: this.spec.maxHp, banner })
  }
}
