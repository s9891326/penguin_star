import Phaser from 'phaser'
import { BOSS_TEX } from '../../art/bossArt'
import { burst } from '../../systems/fx'
import type { EnemyDef } from '../enemies/Enemy'
import { EnemyProjectile } from '../enemies/EnemyProjectile'
import type { Enemy } from '../enemies/Enemy'
import { BossBase } from './BossBase'
import type { BossContext } from './BossBase'
import { AttackDeck, dartAngles, icicleXs, SNAKE_MOVES, SNAKE_PHASES } from './bossLogic'
import type { SnakeAttack } from './bossLogic'
import { SmallSnowball } from './SnowBear'
import type { Hazard } from './SnowBear'

const SNAKE: EnemyDef = {
  texture: BOSS_TEX.rattlesnake,
  w: 56,
  h: 40,
  hp: 999,
  speed: 0,
  grabbable: false,
  drop: 'star',
}

export const TUMBLEWEED: EnemyDef = {
  texture: BOSS_TEX.tumbleweed,
  w: 14,
  h: 14,
  hp: 1,
  speed: 46,
  grabbable: true,
  drop: 'star',
}

const MAX_HP = 22
const WALL = 16
const INTRO_TIME = 2.2
const QUICK_INTRO_TIME = 0.5
const WINDUP = { dart: 0.6, dash: 0.8, spikes: 0.6, leap: 0.6, rattle: 0.7 }
const RECOVER = 0.8
const DASH_RECOVER = 1.1
const MAX_MINIONS = 3
const DART_SPEED = 170
const DART_SPREAD = 0.5
const DART = { radius: 3, color: 0xdcdce6, stroke: 0x3a2a20 }
const SAND = { radius: 7, color: 0xe8c9a0, stroke: 0x8a5a2e }
const LEAP_VELOCITY = 330
const LEAP_VX_MAX = 190
const RING_DARTS = 12
const SPIKE_WARN = 0.7
const SPIKE_UP = 0.4
const SPIKE_W = 14
const SPIKE_H = 30
const WINDUP_TINT = 0xffd9b8

type State = 'intro' | 'rest' | 'windup' | 'dashing' | 'leaping' | 'recover'

/** 沙地尖刺：地面先冒出一圈紅色警示 0.7 秒，再竄出尖刺 0.4 秒，碰到玩家受傷。 */
class SandSpike implements Hazard {
  alive = true
  private readonly mark: Phaser.GameObjects.Ellipse
  private spike?: Phaser.GameObjects.Triangle
  private warn = SPIKE_WARN
  private up = SPIKE_UP

  private readonly ctx: BossContext
  private readonly x: number
  private readonly floorY: number

  constructor(ctx: BossContext, x: number, floorY: number) {
    this.ctx = ctx
    this.x = x
    this.floorY = floorY
    this.mark = ctx.scene.add
      .ellipse(x, floorY - 1, SPIKE_W + 6, 5, 0xe2574c)
      .setStrokeStyle(1.5, 0x3a2a20)
      .setDepth(5)
    ctx.scene.events.on(Phaser.Scenes.Events.UPDATE, this.step, this)
  }

  private step(_time: number, delta: number) {
    const dt = Math.min(delta, 50) / 1000
    if (this.warn > 0) {
      this.warn -= dt
      this.mark.setAlpha(Math.floor(this.warn * 10) % 2 ? 0.35 : 1)
      if (this.warn <= 0) {
        this.mark.destroy()
        burst(this.ctx.scene, this.x, this.floorY, {
          count: 6,
          colors: [0xe8c9a0, 0xc9a16a],
          spread: 18,
        })
        this.spike = this.ctx.scene.add
          .triangle(
            this.x,
            this.floorY - SPIKE_H / 2,
            0,
            SPIKE_H,
            SPIKE_W,
            SPIKE_H,
            SPIKE_W / 2,
            0,
            0xd9b45c,
          )
          .setStrokeStyle(2, 0x3a2a20)
          .setDepth(5)
      }
      return
    }
    this.up -= dt
    const box = { x: this.x - SPIKE_W / 2, y: this.floorY - SPIKE_H, w: SPIKE_W, h: SPIKE_H }
    for (const p of this.ctx.playersIn(box)) p.hurt(p.bounds.x + p.bounds.w / 2 >= this.x ? 1 : -1)
    if (this.up <= 0) this.destroy()
  }

  destroy() {
    if (!this.alive) return
    this.alive = false
    this.ctx.scene.events.off(Phaser.Scenes.Events.UPDATE, this.step, this)
    this.mark.destroy()
    this.spike?.destroy()
  }
}

/**
 * 響尾蛇鏢客（W2 BOSS）。射飛鏢扇形（同時丟出可套的滾草球）、低身衝撞穿過場地、地面冒出尖刺、
 * 撲向玩家並震出兩道沙浪。血量剩一半進入第二階段：休息變短、飛鏢變多、衝撞更快、尖刺更密、
 * 一次丟兩顆滾草球，還會往四面八方連射兩圈飛鏢。
 * 打倒牠的辦法：套住滾草球、吐成星星射向牠；衝撞時跳過去、飛鏢可以躲在空隙裡。
 */
export class Rattlesnake extends BossBase {
  private state: State = 'intro'
  private timer: number
  private attack: SnakeAttack = 'dart'
  private readonly deck = new AttackDeck(SNAKE_MOVES)
  private hazards: Hazard[] = []
  private minions: Enemy[] = []
  private landed = false
  private airborne = false
  private readonly floorY: number

  constructor(ctx: BossContext, x: number, feetY: number, quick: boolean) {
    super(ctx, x, feetY, SNAKE, { name: '響尾蛇鏢客', maxHp: MAX_HP })
    this.floorY = feetY
    this.timer = quick ? QUICK_INTRO_TIME : INTRO_TIME
    this.body.reset(x, ctx.arena.y - 60 - SNAKE.h / 2)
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
            colors: [0xe8c9a0, 0xc9a16a],
            spread: 40,
          })
        }
        if (this.landed && this.timer <= 0) {
          this.endIntro()
          this.enter('rest', SNAKE_PHASES[this.phase].rest)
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
      case 'dashing': {
        const hitWall = this.dir > 0 ? b.blocked.right : b.blocked.left
        b.velocity.x = this.dir * SNAKE_PHASES[this.phase].dashSpeed
        if (hitWall) this.endDash()
        break
      }
      case 'leaping':
        if (!b.blocked.down) this.airborne = true
        else if (this.airborne) {
          b.velocity.x = 0
          this.shockwaves(this.floorY, SAND)
          this.endDash()
        }
        break
      case 'recover':
        b.velocity.x = 0
        if (this.timer <= 0) this.enter('rest', SNAKE_PHASES[this.phase].rest)
        break
    }
  }

  protected onPhase() {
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
    const p = this.bossCtx.nearestPlayer(this.body.center)
    if (p) this.dir = p.x + p.w / 2 > this.body.center.x ? 1 : -1
  }

  private startWindup() {
    this.facePlayer()
    this.attack = this.deck.next(this.phase)
    this.sprite.setTint(WINDUP_TINT) // 預告：要出招了
    this.enter('windup', WINDUP[this.attack])
  }

  private fire() {
    this.sprite.clearTint()
    const cfg = SNAKE_PHASES[this.phase]
    switch (this.attack) {
      case 'dart':
        this.throwDarts(cfg.darts)
        for (let i = 0; i < cfg.tumbleweeds; i++) this.throwTumbleweed(i)
        this.enter('recover', RECOVER)
        break
      case 'dash':
        this.enter('dashing', 0)
        break
      case 'leap':
        this.leapAtPlayer(LEAP_VELOCITY, LEAP_VX_MAX)
        this.airborne = false
        this.enter('leaping', 0)
        break
      case 'rattle':
        // 第二圈剛好補在第一圈的空隙
        for (const ring of [0, 1]) this.later(ring * 0.6, () => this.dartRing(ring * 0.5))
        this.enter('recover', RECOVER + 0.8)
        break
      case 'spikes': {
        const { arena } = this.bossCtx
        const xs = icicleXs(
          arena.x + WALL + 8,
          arena.x + arena.w - WALL - 8,
          cfg.spikes,
          Math.random,
        )
        for (const x of xs) this.hazards.push(new SandSpike(this.bossCtx, x, this.floorY))
        this.enter('recover', RECOVER + 0.6)
        break
      }
    }
  }

  private endDash() {
    this.bossCtx.shake(300, 0.012)
    const b = this.body
    burst(this.bossCtx.scene, b.center.x, b.bottom, {
      count: 8,
      colors: [0xe8c9a0, 0xc9a16a],
      spread: 30,
    })
    this.enter('recover', DASH_RECOVER)
  }

  private dartRing(shift: number) {
    const { x, y } = this.body.center
    for (let i = 0; i < RING_DARTS; i++) {
      const a = ((i + shift) / RING_DARTS) * Math.PI * 2
      this.shoot(x, y, {
        vx: Math.cos(a) * DART_SPEED * 0.8,
        vy: Math.sin(a) * DART_SPEED * 0.8,
        look: DART,
      })
    }
  }

  /** 飛鏢扇形：瞄著玩家，左右各散開一點。 */
  private throwDarts(count: number) {
    const b = this.body
    const muzzle = { x: b.center.x + this.dir * 34, y: b.center.y - 6 }
    const p = this.bossCtx.nearestPlayer(this.body.center)
    const aim = p
      ? Math.atan2(p.y + p.h / 2 - muzzle.y, p.x + p.w / 2 - muzzle.x)
      : this.dir > 0
        ? 0
        : Math.PI
    for (const a of dartAngles(aim, count, DART_SPREAD)) {
      new EnemyProjectile(this.bossCtx, {
        ...muzzle,
        vx: Math.cos(a) * DART_SPEED,
        vy: Math.sin(a) * DART_SPEED,
        gravity: 0,
        ...DART,
        life: 3,
      })
    }
  }

  private throwTumbleweed(i: number) {
    if (this.minions.length >= MAX_MINIONS) return
    const { x, y } = this.body.center
    const ball = new SmallSnowball(this.bossCtx, x + this.dir * 34, y - 6, TUMBLEWEED, [
      x - 400,
      x + 400,
    ])
    ball.launch(this.dir * (70 + i * 55), -230)
    this.bossCtx.addEnemy(ball)
    this.minions.push(ball)
  }
}
