import { useSessionStore } from '../../../store/sessionStore'
import { sfx } from '../../systems/audio'
import { burst } from '../../systems/fx'
import { Enemy } from '../enemies/Enemy'
import type { EnemyContext, EnemyDef } from '../enemies/Enemy'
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

  protected publish(banner: boolean) {
    useSessionStore
      .getState()
      .setBoss({ name: this.spec.name, hp: this.bossHp, maxHp: this.spec.maxHp, banner })
  }
}
