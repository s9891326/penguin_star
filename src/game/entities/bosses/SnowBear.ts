import Phaser from 'phaser'
import { BOSS_TEX } from '../../art/bossArt'
import { burst } from '../../systems/fx'
import { Enemy } from '../enemies/Enemy'
import type { EnemyDef } from '../enemies/Enemy'
import { overlaps, pointInRects } from '../playerLogic'
import { BossBase } from './BossBase'
import type { BossContext } from './BossBase'
import { BEAR_PHASES, icicleXs, nextAttack } from './bossLogic'
import type { BearAttack, BossPhase } from './bossLogic'

/** 招式放出來的東西：自己更新，BOSS 被擊敗或玩家重生時清掉。 */
export interface Hazard {
  alive: boolean
  destroy(): void
}

const BEAR: EnemyDef = {
  texture: BOSS_TEX.snowBear,
  w: 60,
  h: 68,
  hp: 999,
  speed: 0,
  grabbable: false,
  drop: 'star',
}

const MAX_HP = 10
const WALL = 16 // 場地左右各有一格牆
const INTRO_TIME = 2.2
const QUICK_INTRO_TIME = 0.5
const WINDUP = { throw: 0.6, roll: 0.7, quake: 0.6 }
const RECOVER = 0.7
const JUMP_VELOCITY = 320
const JUMP_VX_MAX = 150
const MAX_MINIONS = 3
const BALL_RADIUS = 13
const ICICLE_WARN = 0.7
const ICICLE_FALL_SPEED = 300

const WINDUP_TINT = 0xffd9b8

type State = 'intro' | 'rest' | 'windup' | 'rolling' | 'jump' | 'recover'

// ───────────── 招式放出來的東西 ─────────────

/** 大雪球：貼地滾過場地，碰到玩家受傷；跳過去或站上平台就能躲開。 */
class RollingSnowball implements Hazard {
  alive = true
  private readonly view: Phaser.GameObjects.Container
  private readonly ctx: BossContext
  private x: number
  private readonly y: number
  private readonly dir: 1 | -1
  private readonly speed: number

  constructor(ctx: BossContext, x: number, floorY: number, dir: 1 | -1, speed: number) {
    this.ctx = ctx
    this.x = x
    this.y = floorY - BALL_RADIUS
    this.dir = dir
    this.speed = speed
    const ball = ctx.scene.add.circle(0, 0, BALL_RADIUS, 0xf4fbff).setStrokeStyle(2, 0x6fb3d9)
    const spot = ctx.scene.add.circle(5, -3, 4, 0xbfe3f7)
    this.view = ctx.scene.add.container(x, this.y, [ball, spot]).setDepth(5)
    ctx.scene.events.on(Phaser.Scenes.Events.UPDATE, this.step, this)
  }

  private step(_time: number, delta: number) {
    const dt = Math.min(delta, 50) / 1000
    this.x += this.dir * this.speed * dt
    this.view.setPosition(this.x, this.y)
    this.view.rotation += (this.dir * this.speed * dt) / BALL_RADIUS

    const { arena } = this.ctx
    const r = BALL_RADIUS
    const player = this.ctx.playerBounds()
    if (player && overlaps({ x: this.x - r, y: this.y - r, w: r * 2, h: r * 2 }, player))
      this.ctx.hurtPlayer(this.dir)
    if (this.x - r <= arena.x + WALL || this.x + r >= arena.x + arena.w - WALL) {
      burst(this.ctx.scene, this.x, this.y, { count: 8, colors: [0xffffff, 0xd8f4ff], spread: 24 })
      this.destroy()
    }
  }

  destroy() {
    if (!this.alive) return
    this.alive = false
    this.ctx.scene.events.off(Phaser.Scenes.Events.UPDATE, this.step, this)
    this.view.destroy()
  }
}

/** 冰柱：天花板先閃紅色預告 0.7 秒，再垂直掉下來。 */
class Icicle implements Hazard {
  alive = true
  private readonly ctx: BossContext
  private readonly x: number
  private readonly mark: Phaser.GameObjects.Triangle
  private spike?: Phaser.GameObjects.Triangle
  private warn = ICICLE_WARN
  private tipY = 0

  constructor(ctx: BossContext, x: number) {
    this.ctx = ctx
    this.x = x
    this.mark = ctx.scene.add
      .triangle(x, ctx.arena.y + 10, 0, 0, 14, 0, 7, 12, 0xe2574c)
      .setStrokeStyle(1.5, 0x3a2a20)
      .setDepth(8)
    ctx.scene.events.on(Phaser.Scenes.Events.UPDATE, this.step, this)
  }

  private step(_time: number, delta: number) {
    const dt = Math.min(delta, 50) / 1000
    if (this.warn > 0) {
      this.warn -= dt
      this.mark.setAlpha(Math.floor(this.warn * 10) % 2 ? 0.35 : 1)
      if (this.warn <= 0) {
        this.mark.destroy()
        this.tipY = this.ctx.arena.y
        this.spike = this.ctx.scene.add
          .triangle(this.x, this.tipY - 13, 0, 0, 12, 0, 6, 26, 0xcfeeff)
          .setStrokeStyle(2, 0x6fb3d9)
          .setDepth(6)
      }
      return
    }
    const spike = this.spike
    if (!spike) return
    this.tipY += ICICLE_FALL_SPEED * dt
    spike.y = this.tipY - 13

    const player = this.ctx.playerBounds()
    if (player && overlaps({ x: this.x - 5, y: this.tipY - 26, w: 10, h: 26 }, player)) {
      this.ctx.hurtPlayer(player.x + player.w / 2 >= this.x ? 1 : -1)
      return this.shatter()
    }
    const { geo } = this.ctx
    if (pointInRects(this.x, this.tipY, geo.solids) || pointInRects(this.x, this.tipY, geo.oneWays))
      this.shatter()
  }

  private shatter() {
    burst(this.ctx.scene, this.x, this.tipY, {
      count: 7,
      colors: [0xffffff, 0xcfeeff, 0x9fd8f5],
      spread: 22,
      radius: 2.5,
    })
    this.destroy()
  }

  destroy() {
    if (!this.alive) return
    this.alive = false
    this.ctx.scene.events.off(Phaser.Scenes.Events.UPDATE, this.step, this)
    this.mark.destroy()
    this.spike?.destroy()
  }
}

export const SNOWBALL: EnemyDef = {
  texture: BOSS_TEX.snowball,
  w: 14,
  h: 14,
  hp: 1,
  speed: 40,
  grabbable: true,
  drop: 'star',
}
const SNOWBALL_LIFE = 12 // 滾草球（響尾蛇鏢客）也沿用這個小怪

/** 大熊丟出來的小雪球：落地後朝玩家滾過去。用套索套住它、當星星吐向大熊，是打倒 BOSS 的辦法。 */
export class SmallSnowball extends Enemy {
  private life = SNOWBALL_LIFE

  /** 以 (vx, vy) 丟出去。 */
  launch(vx: number, vy: number) {
    this.body.setVelocity(vx, vy)
  }

  protected behave(dt: number) {
    this.life -= dt
    if (this.life <= 0) return this.destroy()
    if (!this.body.blocked.down) return // 還在空中：保持丟出去的速度
    const p = this.ctx.playerBounds()
    if (p) this.dir = p.x + p.w / 2 > this.body.center.x ? 1 : -1
    this.body.velocity.x = this.dir * this.def.speed
  }
}

// ───────────── 滾雪球大熊 ─────────────

/**
 * 滾雪球大熊（W1 BOSS）。三招輪流：丟小雪球（可套）→ 滾大雪球橫越場地 → 跳起震地、冰柱掉落。
 * 血量剩一半進入第二階段：休息變短、雪球變快、一次滾兩顆、多丟一顆小雪球、冰柱變多。
 */
export class SnowBear extends BossBase {
  private state: State = 'intro'
  private timer: number
  private attack: BearAttack = nextAttack(null)
  private hazards: Hazard[] = []
  private minions: Enemy[] = []
  private landed = false
  private airborne = false
  private rollsLeft = 0
  private rollGap = 0
  private readonly floorY: number

  constructor(ctx: BossContext, x: number, feetY: number, quick: boolean) {
    super(ctx, x, feetY, BEAR, { name: '滾雪球大熊', maxHp: MAX_HP })
    this.floorY = feetY
    this.timer = quick ? QUICK_INTRO_TIME : INTRO_TIME
    // 從畫面上方掉下來登場
    this.body.reset(x, ctx.arena.y - 60 - BEAR.h / 2)
  }

  protected tick(dt: number) {
    this.timer -= dt
    this.minions = this.minions.filter((m) => m.alive)
    this.hazards = this.hazards.filter((h) => h.alive)
    const b = this.body

    switch (this.state) {
      case 'intro':
        if (!this.landed && b.blocked.down) {
          this.landed = true
          this.bossCtx.shake(400, 0.014)
          burst(this.bossCtx.scene, b.center.x, b.bottom, {
            count: 10,
            colors: [0xffffff, 0xd8f4ff],
            spread: 40,
          })
        }
        if (this.landed && this.timer <= 0) {
          this.endIntro()
          this.enter('rest', BEAR_REST(this.phase))
        }
        break
      case 'rest':
        b.velocity.x = 0
        this.facePlayer()
        if (this.timer <= 0) this.startWindup()
        break
      case 'windup':
        b.velocity.x = 0
        if (this.timer <= 0) this.fire()
        break
      case 'rolling':
        b.velocity.x = 0
        this.rollGap -= dt
        if (this.rollsLeft > 0 && this.rollGap <= 0) this.spawnBall()
        if (this.rollsLeft === 0 && !this.hazards.some((h) => h instanceof RollingSnowball))
          this.enter('recover', RECOVER)
        break
      case 'jump':
        if (!this.airborne && !b.blocked.down) this.airborne = true
        else if (this.airborne && b.blocked.down) this.land()
        break
      case 'recover':
        b.velocity.x = 0
        if (this.timer <= 0) this.enter('rest', BEAR_REST(this.phase))
        break
    }
  }

  protected onPhase() {
    // 第二階段：怒吼一下（泛紅），休息時間與招式數值由 BEAR_PHASES 控制
    this.sprite.setTint(0xffc9c0)
    this.bossCtx.scene.time.delayedCall(300, () => this.alive && this.sprite.clearTint())
  }

  protected onDefeat() {
    for (const h of this.hazards) h.destroy()
    this.hazards = []
    for (const m of this.minions) m.destroy()
    this.minions = []
  }

  destroy() {
    for (const h of this.hazards) h.destroy()
    this.hazards = []
    super.destroy()
  }

  private enter(state: State, time: number) {
    this.state = state
    this.timer = time
  }

  private facePlayer() {
    const p = this.bossCtx.playerBounds()
    if (p) this.dir = p.x + p.w / 2 > this.body.center.x ? 1 : -1
  }

  private startWindup() {
    this.facePlayer()
    this.sprite.setTint(WINDUP_TINT) // 預告：要出招了
    this.enter('windup', WINDUP[this.attack])
  }

  private fire() {
    this.sprite.clearTint()
    const cfg = BEAR_PHASES[this.phase]
    switch (this.attack) {
      case 'throw':
        for (let i = 0; i < cfg.throws; i++) this.throwSnowball(i)
        this.enter('recover', RECOVER)
        break
      case 'roll':
        this.rollsLeft = cfg.balls
        this.rollGap = 0
        this.enter('rolling', 0)
        break
      case 'quake': {
        const p = this.bossCtx.playerBounds()
        const airtime = (2 * JUMP_VELOCITY) / this.bossCtx.scene.physics.world.gravity.y
        const dx = p ? p.x + p.w / 2 - this.body.center.x : 0
        this.body.setVelocity(
          Phaser.Math.Clamp(dx / airtime, -JUMP_VX_MAX, JUMP_VX_MAX),
          -JUMP_VELOCITY,
        )
        this.airborne = false
        this.enter('jump', 0)
        break
      }
    }
    this.attack = nextAttack(this.attack)
  }

  private throwSnowball(i: number) {
    if (this.minions.length >= MAX_MINIONS) return
    const { x, y } = this.body.center
    const ball = new SmallSnowball(this.bossCtx, x + this.dir * 34, y - 6, SNOWBALL, [
      x - 400,
      x + 400,
    ])
    ball.launch(this.dir * (70 + i * 55), -230)
    this.bossCtx.addEnemy(ball)
    this.minions.push(ball)
  }

  private spawnBall() {
    this.rollsLeft--
    this.rollGap = 0.8
    const speed = BEAR_PHASES[this.phase].ballSpeed
    this.hazards.push(
      new RollingSnowball(
        this.bossCtx,
        this.body.center.x + this.dir * 44,
        this.floorY,
        this.dir,
        speed,
      ),
    )
  }

  private land() {
    const b = this.body
    this.bossCtx.shake(350, 0.014)
    burst(this.bossCtx.scene, b.center.x, b.bottom, {
      count: 12,
      colors: [0xffffff, 0xd8f4ff],
      spread: 46,
    })
    const { arena } = this.bossCtx
    const xs = icicleXs(
      arena.x + WALL + 8,
      arena.x + arena.w - WALL - 8,
      BEAR_PHASES[this.phase].icicles,
      Math.random,
    )
    for (const x of xs) this.hazards.push(new Icicle(this.bossCtx, x))
    this.enter('recover', RECOVER + 0.4)
  }
}

const BEAR_REST = (phase: BossPhase) => BEAR_PHASES[phase].rest
