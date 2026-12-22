import Phaser from 'phaser'
import { BOSS_TEX } from '../../art/bossArt'
import { FX, FX_SIZE } from '../../art/fxTextures'
import { burst } from '../../systems/fx'
import type { Enemy, EnemyDef } from '../enemies/Enemy'
import { EnemyProjectile } from '../enemies/EnemyProjectile'
import { BossBase } from './BossBase'
import type { BossContext } from './BossBase'
import { ANGLER_MOVES, ANGLER_PHASES, AttackDeck, dartAngles, icicleXs } from './bossLogic'
import type { AnglerAttack } from './bossLogic'
import { SmallSnowball } from './SnowBear'
import type { Hazard } from './SnowBear'

const ANGLER: EnemyDef = {
  texture: BOSS_TEX.anglerKing,
  w: 56,
  h: 44,
  hp: 999,
  speed: 0,
  grabbable: false,
  drop: 'star',
}

export const PUFFER: EnemyDef = {
  texture: BOSS_TEX.pufferOrb,
  w: 14,
  h: 14,
  hp: 1,
  speed: 46,
  grabbable: true,
  drop: 'star',
}

const MAX_HP = 24
const WALL = 16
const INTRO_TIME = 2.2
const QUICK_INTRO_TIME = 0.5
const WINDUP = { lights: 0.6, lunge: 0.9, geysers: 0.6, rain: 0.6, double: 0.9 }
const RECOVER = 0.8
const LUNGE_RECOVER = 1.1
/** 來回衝：第二次的預告時間 */
const RELUNGE_WINDUP = 0.65
const BUBBLE = { radius: 7, color: 0x9fe0ff, stroke: 0xffffff }
/** 泡泡雨：幾顆、隔多久掉一顆 */
const RAIN_COUNT = 9
const RAIN_GAP = 0.18
const MAX_MINIONS = 3
const LIGHT_SPEED = 150
const LIGHT_SPREAD = 0.7
const GEYSER_WARN = 0.7
const GEYSER_UP = 0.5
const GEYSER_W = 16
/** 身體中心離地的高度（懸浮時） */
const HOVER = 34
const DESCEND_SPEED = 130
const WINDUP_TINT = 0xcfe6ff

type State = 'intro' | 'rest' | 'windup' | 'lunging' | 'recover'

/** 氣泡柱：地面先冒出一圈藍色警示 0.7 秒，再噴出一道垂直的氣泡柱 0.5 秒，碰到玩家受傷。 */
class BubbleGeyser implements Hazard {
  alive = true
  private readonly mark: Phaser.GameObjects.Ellipse
  private column?: Phaser.GameObjects.Rectangle
  private warn = GEYSER_WARN
  private up = GEYSER_UP

  private readonly ctx: BossContext
  private readonly x: number
  private readonly floorY: number

  constructor(ctx: BossContext, x: number, floorY: number) {
    this.ctx = ctx
    this.x = x
    this.floorY = floorY
    this.mark = ctx.scene.add
      .ellipse(x, floorY - 1, GEYSER_W + 8, 5, 0x5ec8ff)
      .setStrokeStyle(1.5, 0x3a2a20)
      .setDepth(5)
    ctx.scene.events.on(Phaser.Scenes.Events.UPDATE, this.step, this)
  }

  private get top() {
    return this.ctx.arena.y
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
          colors: [0xffffff, 0x9fe0ff],
          spread: 18,
        })
        const h = this.floorY - this.top
        this.column = this.ctx.scene.add
          .rectangle(this.x, this.floorY - h / 2, GEYSER_W, h, 0x9fe0ff, 0.55)
          .setStrokeStyle(2, 0xffffff, 0.9)
          .setDepth(5)
      }
      return
    }
    this.up -= dt
    const box = {
      x: this.x - GEYSER_W / 2,
      y: this.top,
      w: GEYSER_W,
      h: this.floorY - this.top,
    }
    for (const p of this.ctx.playersIn(box)) p.hurt(p.bounds.x + p.bounds.w / 2 >= this.x ? 1 : -1)
    if (this.up <= 0) this.destroy()
  }

  destroy() {
    if (!this.alive) return
    this.alive = false
    this.ctx.scene.events.off(Phaser.Scenes.Events.UPDATE, this.step, this)
    this.mark.destroy()
    this.column?.destroy()
  }
}

/**
 * 鮟鱇燈籠王（W4 BOSS）。懸浮在場地裡：頭上的燈籠射出光球扇形（同時變出可套的河豚球）、
 * 鎖定玩家的高度預告一條線後橫衝過場地、地面冒出氣泡柱、泡泡雨從一側掃到另一側。
 * 血量剩一半進入第二階段：休息變短、光球變多、衝撞更快、氣泡柱更密、一次變兩顆河豚球，還會來回衝兩次。
 * 打倒牠的辦法：套住河豚球、吐成星星射向牠；衝撞時跳過去（或趴低）、氣泡柱看預告圈閃開。
 */
export class AnglerKing extends BossBase {
  private state: State = 'intro'
  private timer: number
  private attack: AnglerAttack = 'lights'
  private readonly deck = new AttackDeck(ANGLER_MOVES)
  private hazards: Hazard[] = []
  private minions: Enemy[] = []
  private landed = false
  private lungeY = 0
  private lungesLeft = 0
  private bob = 0
  private lure: Phaser.GameObjects.Image
  private line?: Phaser.GameObjects.Rectangle
  private readonly floorY: number

  constructor(ctx: BossContext, x: number, feetY: number, quick: boolean) {
    super(ctx, x, feetY, ANGLER, { name: '鮟鱇燈籠王', maxHp: MAX_HP })
    this.floorY = feetY
    this.timer = quick ? QUICK_INTRO_TIME : INTRO_TIME
    this.body.setAllowGravity(false)
    this.body.reset(x, ctx.arena.y - 60 - ANGLER.h / 2)
    this.body.velocity.y = DESCEND_SPEED // 從畫面上方游下來登場
    // 起點在世界上緣之外：入場期間要關掉邊界碰撞，否則會被卡在頂端、速度歸零
    this.body.setCollideWorldBounds(false)
    this.lure = ctx.scene.add
      .image(x, this.body.center.y, FX.glow)
      .setScale(46 / FX_SIZE)
      .setTint(0xffe58a)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(5)
  }

  protected tick(dt: number) {
    this.timer -= dt
    this.bob += dt
    this.minions = this.minions.filter((m) => m.alive)
    this.hazards = this.hazards.filter((h) => h.alive)
    const b = this.body
    const hoverY = this.floorY - HOVER

    switch (this.state) {
      case 'intro':
        if (!this.landed && b.center.y >= hoverY) {
          this.landed = true
          b.velocity.y = 0
          b.setCollideWorldBounds(true)
          this.bossCtx.shake(400, 0.012)
          burst(this.bossCtx.scene, b.center.x, b.center.y, {
            count: 10,
            colors: [0xffffff, 0x9fe0ff],
            spread: 40,
          })
        }
        if (this.landed && this.timer <= 0) {
          this.endIntro()
          this.enter('rest', ANGLER_PHASES[this.phase].rest)
        }
        break
      case 'rest':
        this.hover(hoverY)
        this.facePlayer()
        if (this.timer <= 0) this.startWindup()
        break
      case 'windup':
        if (this.line) {
          this.approachY(this.lungeY)
          this.line?.setAlpha(Math.floor(this.timer * 10) % 2 ? 0.35 : 0.9)
        } else this.hover(hoverY)
        if (this.timer <= 0) this.fire()
        break
      case 'lunging': {
        const hitWall = this.dir > 0 ? b.blocked.right : b.blocked.left
        b.velocity.x = this.dir * ANGLER_PHASES[this.phase].lungeSpeed
        this.approachY(this.lungeY)
        if (hitWall) this.endLunge()
        break
      }
      case 'recover':
        this.hover(hoverY)
        if (this.timer <= 0) this.enter('rest', ANGLER_PHASES[this.phase].rest)
        break
    }
    this.lure.setPosition(b.center.x + this.dir * 26, b.center.y - 22)
  }

  protected onPhase() {
    this.sprite.setTint(0x9fc8ff)
    this.bossCtx.scene.time.delayedCall(300, () => this.alive && this.sprite.clearTint())
  }

  protected onDefeat() {
    this.clearAttacks()
    this.lure.setVisible(false)
    this.body.setAllowGravity(true)
  }

  destroy() {
    this.clearAttacks()
    this.lure.destroy()
    super.destroy()
  }

  private clearAttacks() {
    for (const h of this.hazards) h.destroy()
    this.hazards = []
    for (const m of this.minions) m.destroy()
    this.minions = []
    this.line?.destroy()
    this.line = undefined
  }

  private enter(state: State, time: number) {
    this.state = state
    this.timer = time
  }

  private facePlayer() {
    const p = this.bossCtx.nearestPlayer(this.body.center)
    if (p) this.dir = p.x + p.w / 2 > this.body.center.x ? 1 : -1
  }

  /** 朝指定高度游過去（垂直速度與距離成正比，不會抖）。 */
  private approachY(y: number) {
    this.body.velocity.y = (y - this.body.center.y) * 6
  }

  /** 原地懸浮：在 hoverY 上下輕輕飄。 */
  private hover(hoverY: number) {
    this.body.velocity.x = 0
    this.approachY(hoverY + Math.sin(this.bob * 2) * 5)
  }

  private startWindup() {
    this.facePlayer()
    this.attack = this.deck.next(this.phase)
    if (this.attack === 'lunge' || this.attack === 'double') this.markLunge()
    this.sprite.setTint(WINDUP_TINT) // 預告：要出招了
    this.enter('windup', WINDUP[this.attack])
  }

  /** 衝撞預告：鎖定玩家當下的高度，畫一條橫貫場地的線。 */
  private markLunge() {
    const { arena } = this.bossCtx
    const p = this.bossCtx.nearestPlayer(this.body.center)
    const py = p ? p.y + p.h / 2 : this.floorY - HOVER
    this.lungeY = Math.max(arena.y + 50, Math.min(this.floorY - 26, py))
    this.line = this.bossCtx.scene.add
      .rectangle(arena.x + arena.w / 2, this.lungeY, arena.w - WALL * 2, 6, 0xff7a7a, 0.6)
      .setDepth(5)
  }

  private fire() {
    this.sprite.clearTint()
    const cfg = ANGLER_PHASES[this.phase]
    switch (this.attack) {
      case 'lights':
        this.shootLights(cfg.lights)
        for (let i = 0; i < cfg.orbs; i++) this.conjurePuffer(i)
        this.enter('recover', RECOVER)
        break
      case 'lunge':
      case 'double':
        this.lungesLeft = this.attack === 'double' ? 1 : 0
        this.line?.destroy()
        this.line = undefined
        this.enter('lunging', 0)
        break
      case 'rain':
        this.rain()
        this.enter('recover', RECOVER + RAIN_COUNT * RAIN_GAP)
        break
      case 'geysers': {
        const { arena } = this.bossCtx
        const xs = icicleXs(
          arena.x + WALL + 8,
          arena.x + arena.w - WALL - 8,
          cfg.geysers,
          Math.random,
        )
        for (const x of xs) this.hazards.push(new BubbleGeyser(this.bossCtx, x, this.floorY))
        this.enter('recover', RECOVER + 0.6)
        break
      }
    }
  }

  private endLunge() {
    this.bossCtx.shake(300, 0.012)
    const b = this.body
    burst(this.bossCtx.scene, b.center.x, b.center.y, {
      count: 8,
      colors: [0xffffff, 0x9fe0ff],
      spread: 30,
    })
    if (this.lungesLeft === 0) return this.enter('recover', LUNGE_RECOVER)
    // 來回衝：重新鎖定高度，再衝回來一次
    this.attack = 'lunge'
    this.facePlayer()
    this.markLunge()
    this.enter('windup', RELUNGE_WINDUP)
  }

  /** 泡泡雨：從離玩家比較遠的那一側開始，一顆接一顆掃過整個場地。 */
  private rain() {
    const { arena } = this.bossCtx
    const slot = (arena.w - WALL * 2) / RAIN_COUNT
    const fromLeft = this.playerDx() + this.body.center.x > arena.x + arena.w / 2
    for (let i = 0; i < RAIN_COUNT; i++) {
      const k = fromLeft ? i : RAIN_COUNT - 1 - i
      const x = arena.x + WALL + slot * (k + 0.5)
      this.later(i * RAIN_GAP, () => this.strike(x, this.floorY, BUBBLE))
    }
  }

  /** 光球扇形：從頭上的燈籠射出，瞄著玩家、左右各散開一點。 */
  private shootLights(count: number) {
    const muzzle = { x: this.body.center.x + this.dir * 26, y: this.body.center.y - 22 }
    const p = this.bossCtx.nearestPlayer(this.body.center)
    const aim = p
      ? Math.atan2(p.y + p.h / 2 - muzzle.y, p.x + p.w / 2 - muzzle.x)
      : this.dir > 0
        ? 0
        : Math.PI
    for (const a of dartAngles(aim, count, LIGHT_SPREAD)) {
      new EnemyProjectile(this.bossCtx, {
        ...muzzle,
        vx: Math.cos(a) * LIGHT_SPEED,
        vy: Math.sin(a) * LIGHT_SPEED,
        gravity: 0,
        radius: 4,
        color: 0xfff3a0,
        stroke: 0x2f86d6,
        life: 3.5,
      })
    }
  }

  private conjurePuffer(i: number) {
    if (this.minions.length >= MAX_MINIONS) return
    const { x, y } = this.body.center
    const ball = new SmallSnowball(this.bossCtx, x + this.dir * 30, y - 6, PUFFER, [
      x - 400,
      x + 400,
    ])
    ball.launch(this.dir * (70 + i * 55), -230)
    this.bossCtx.addEnemy(ball)
    this.minions.push(ball)
  }
}
