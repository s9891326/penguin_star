import type Phaser from 'phaser'
import { ART_SCALE } from '../../art/artScale'
import { BOSS_TEX } from '../../art/bossArt'
import { burst } from '../../systems/fx'
import { Enemy } from '../enemies/Enemy'
import type { EnemyContext, EnemyDef } from '../enemies/Enemy'
import { EnemyProjectile } from '../enemies/EnemyProjectile'
import { BossBase } from './BossBase'
import type { BossContext } from './BossBase'
import { AttackDeck, icicleXs, SPIRIT_MOVES, SPIRIT_PHASES } from './bossLogic'
import type { SpiritAttack } from './bossLogic'
import { SmallSnowball } from './SnowBear'

const SPIRIT: EnemyDef = {
  texture: BOSS_TEX.mistSpirit,
  w: 52,
  h: 50,
  hp: 999,
  speed: 0,
  grabbable: false,
  drop: 'star',
}

export const FOG_ORB: EnemyDef = {
  texture: BOSS_TEX.fogOrb,
  w: 14,
  h: 14,
  hp: 1,
  speed: 44,
  grabbable: true,
  drop: 'star',
}

/** 分身：長得像本體但半透明，打一下就散掉（套不住）。 */
const CLONE: EnemyDef = { ...SPIRIT, hp: 1, drop: 'fish' }

const MAX_HP = 30
const WALL = 16
const INTRO_TIME = 2.2
const QUICK_INTRO_TIME = 0.5
const WINDUP = { barrage: 0.7, clones: 0.6, tentacle: 0.5, spiral: 0.7, rain: 0.6 }
const RECOVER = 1.1
const MAX_MINIONS = 3
const BULLET_SPEED = 95
/** 螺旋彈：幾顆、隔多久一顆、每顆轉多少 */
const SPIRAL_SHOTS = 18
const SPIRAL_GAP = 0.1
const SPIRAL_TURN = 0.7
const RAIN_DROPS = 7
const FOG_SHOT = { radius: 6, color: 0x9a6ad8, stroke: 0x2b1c3f }
const HOVER = 70
const CLONE_LIFE = 5
const CLONE_SHOT = 1.6
const TENTACLE_WARN = 0.8
const TENTACLE_UP = 0.7
const TENTACLE_W = 16
const TENTACLE_H = 72
const WINDUP_TINT = 0xd9b0ff

function bolt(ctx: EnemyContext, x: number, y: number, angle: number) {
  new EnemyProjectile(ctx, {
    x,
    y,
    vx: Math.cos(angle) * BULLET_SPEED,
    vy: Math.sin(angle) * BULLET_SPEED,
    gravity: 0,
    radius: 4,
    color: 0x9a6ad8,
    stroke: 0x2b1c3f,
    life: 4,
  })
}

/** 分身：飄在原地，隔一陣子朝玩家吐一發黑霧彈，時間到自己消散。 */
class Clone extends Enemy {
  private life = CLONE_LIFE
  private shot = CLONE_SHOT

  constructor(ctx: EnemyContext, x: number, feetY: number) {
    super(ctx, x, feetY, CLONE, [x, x])
    this.body.setAllowGravity(false)
    this.sprite.setAlpha(0.65)
  }

  protected behave(dt: number) {
    this.life -= dt
    this.shot -= dt
    if (this.life <= 0) return this.destroy()
    const p = this.ctx.nearestPlayer(this.body.center)
    if (!p) return
    this.dir = p.x + p.w / 2 > this.body.center.x ? 1 : -1
    if (this.shot > 0) return
    this.shot = CLONE_SHOT
    const { x, y } = this.body.center
    bolt(this.ctx, x, y, Math.atan2(p.y + p.h / 2 - y, p.x + p.w / 2 - x))
  }
}

interface Tentacle {
  x: number
  /** > 0 = 地上預告中；之後 up 倒數 = 伸出來 */
  warn: number
  up: number
  hit: boolean
  mark: Phaser.GameObjects.Rectangle
  view?: Phaser.GameObjects.Image
}

type State = 'intro' | 'rest' | 'windup' | 'recover'

/**
 * 暗霧星靈（最終 BOSS 第一階段）。飄在場地上方：黑霧彈幕（一圈彈＋可套的霧球）、分身（本體換位置，假的打一下就散）、
 * 觸手（地上先冒紫圈再竄出來；打中戴能力帽的玩家會把帽子搶走，打中星靈本體就掉回來）、一顆顆繞出去的螺旋彈。
 * 血量剩一半進入第二階段：彈更密、分身與觸手更多，還會下黑霧雨（地上先有落點）。
 */
export class MistSpirit extends BossBase {
  private state: State = 'intro'
  private timer: number
  private attack: SpiritAttack = 'barrage'
  private readonly deck = new AttackDeck(SPIRIT_MOVES)
  private minions: Enemy[] = []
  private clones: Enemy[] = []
  private tentacles: Tentacle[] = []
  private stolen: string | null = null
  private bob = 0
  private readonly floorY: number

  constructor(ctx: BossContext, x: number, feetY: number, quick: boolean) {
    super(ctx, x, feetY, SPIRIT, { name: '暗霧星靈', maxHp: MAX_HP })
    this.floorY = feetY
    this.timer = quick ? QUICK_INTRO_TIME : INTRO_TIME
    this.body.setAllowGravity(false)
    this.body.reset(x, feetY - HOVER)
    this.sprite.setAlpha(0)
  }

  protected tick(dt: number) {
    this.timer -= dt
    this.bob += dt
    this.minions = this.minions.filter((m) => m.alive)
    this.clones = this.clones.filter((c) => c.alive)
    this.tickTentacles(dt)
    const b = this.body
    b.velocity.x = 0
    b.velocity.y = (this.floorY - HOVER + Math.sin(this.bob * 2) * 8 - b.center.y) * 4

    if (this.state === 'intro') this.sprite.setAlpha(Math.min(1, this.bob))
    else {
      const p = this.bossCtx.nearestPlayer(this.body.center)
      if (p) this.dir = p.x + p.w / 2 > b.center.x ? 1 : -1
    }
    if (this.timer > 0) return

    switch (this.state) {
      case 'intro':
        this.sprite.setAlpha(1)
        this.endIntro()
        this.enter('rest', SPIRIT_PHASES[this.phase].rest)
        break
      case 'rest':
        this.attack = this.deck.next(this.phase)
        this.sprite.setTint(WINDUP_TINT) // 預告：要出招了
        this.enter('windup', WINDUP[this.attack])
        break
      case 'windup':
        this.fire()
        break
      case 'recover':
        this.enter('rest', SPIRIT_PHASES[this.phase].rest)
        break
    }
  }

  damage(amount: number) {
    const before = this.bossHp
    super.damage(amount)
    if (this.bossHp < before && this.stolen) {
      const { x, y } = this.body.center
      this.bossCtx.dropHat(this.stolen, x, y, -this.dir * 80)
      this.stolen = null
    }
  }

  protected onPhase() {
    this.bossCtx.shake(500, 0.012)
  }

  protected onDefeat() {
    this.clearAttacks()
  }

  destroy() {
    this.clearAttacks()
    super.destroy()
  }

  private clearAttacks() {
    for (const m of [...this.minions, ...this.clones]) m.destroy()
    this.minions = []
    this.clones = []
    for (const t of this.tentacles) {
      t.mark.destroy()
      t.view?.destroy()
    }
    this.tentacles = []
  }

  private enter(state: State, time: number) {
    this.state = state
    this.timer = time
  }

  private fire() {
    this.sprite.clearTint()
    const cfg = SPIRIT_PHASES[this.phase]
    switch (this.attack) {
      case 'barrage': {
        const { x, y } = this.body.center
        const offset = Math.random() * Math.PI
        for (let i = 0; i < cfg.bullets; i++)
          bolt(this.bossCtx, x, y, offset + (i / cfg.bullets) * Math.PI * 2)
        for (let i = 0; i < cfg.orbs; i++) this.releaseOrb(i)
        break
      }
      case 'clones':
        this.split(cfg.clones)
        break
      case 'tentacle':
        this.raise(cfg.tentacles)
        break
      case 'spiral': {
        const from = Math.random() * Math.PI * 2
        for (let i = 0; i < SPIRAL_SHOTS; i++)
          this.later(i * SPIRAL_GAP, () => {
            const { x, y } = this.body.center
            bolt(this.bossCtx, x, y, from + i * SPIRAL_TURN)
          })
        return this.enter('recover', RECOVER + SPIRAL_SHOTS * SPIRAL_GAP)
      }
      case 'rain': {
        const { arena } = this.bossCtx
        for (const x of icicleXs(arena.x + 24, arena.x + arena.w - 24, RAIN_DROPS, Math.random))
          this.strike(x, this.floorY, FOG_SHOT)
        break
      }
    }
    this.enter('recover', RECOVER)
  }

  private releaseOrb(i: number) {
    if (this.minions.length >= MAX_MINIONS) return
    const { x, y } = this.body.center
    const orb = new SmallSnowball(this.bossCtx, x + this.dir * 30, y, FOG_ORB, [x - 400, x + 400])
    orb.launch(this.dir * (60 + i * 60), -200)
    this.bossCtx.addEnemy(orb)
    this.minions.push(orb)
  }

  /** 分身：本體和假的一起散到場地各處，本體隨機換到其中一個位置。 */
  private split(count: number) {
    for (const c of this.clones) c.destroy()
    const { arena } = this.bossCtx
    const xs = icicleXs(arena.x + 60, arena.x + arena.w - 60, count + 1, Math.random)
    const mine = Math.floor(Math.random() * xs.length)
    this.puff()
    this.body.reset(xs[mine], this.floorY - HOVER)
    this.puff()
    this.clones = xs
      .filter((_, i) => i !== mine)
      .map((x) => new Clone(this.bossCtx, x, this.floorY - HOVER + SPIRIT.h / 2))
    for (const c of this.clones) this.bossCtx.addEnemy(c)
  }

  private puff() {
    const { x, y } = this.body.center
    burst(this.bossCtx.scene, x, y, { count: 12, colors: [0x9a6ad8, 0x4b3a66], spread: 36 })
  }

  private raise(count: number) {
    const { arena } = this.bossCtx
    const p = this.bossCtx.nearestPlayer(this.body.center)
    const first = p ? p.x + p.w / 2 : arena.x + arena.w / 2
    const rest = icicleXs(
      arena.x + WALL + 20,
      arena.x + arena.w - WALL - 20,
      count - 1,
      Math.random,
    )
    for (const x of count > 1 ? [first, ...rest] : [first]) {
      const mark = this.bossCtx.scene.add
        .rectangle(x, this.floorY - 2, TENTACLE_W + 8, 5, 0xb060ff, 0.8)
        .setDepth(5)
      this.tentacles.push({ x, warn: TENTACLE_WARN, up: TENTACLE_UP, hit: false, mark })
    }
  }

  private tickTentacles(dt: number) {
    for (const t of this.tentacles) {
      if (t.warn > 0) {
        t.warn -= dt
        t.mark.setAlpha(Math.floor(t.warn * 10) % 2 ? 0.3 : 0.9)
        continue
      }
      t.view ??= this.bossCtx.scene.add
        .image(t.x, this.floorY, BOSS_TEX.tentacle)
        .setOrigin(0.5, 1)
        .setDepth(5)
      t.up -= dt
      const grow = Math.min(1, (TENTACLE_UP - t.up) / 0.15, Math.max(0, t.up) / 0.15)
      t.view.setScale(1 / ART_SCALE, grow / ART_SCALE)
      if (!t.hit && grow > 0.5) this.touch(t)
      if (t.up <= 0) {
        t.mark.destroy()
        t.view.destroy()
      }
    }
    this.tentacles = this.tentacles.filter((t) => t.up > 0)
  }

  private touch(t: Tentacle) {
    const area = {
      x: t.x - TENTACLE_W / 2,
      y: this.floorY - TENTACLE_H,
      w: TENTACLE_W,
      h: TENTACLE_H,
    }
    const hit = this.bossCtx.playersIn(area)[0]
    if (!hit) return
    const p = hit.bounds
    t.hit = true
    const taken = this.stolen ? null : hit.stealAbility()
    if (taken) {
      this.stolen = taken
      burst(this.bossCtx.scene, p.x + p.w / 2, p.y, {
        count: 10,
        colors: [0xb060ff, 0xffffff],
        spread: 30,
        star: true,
      })
    } else hit.hurt(p.x + p.w / 2 >= t.x ? 1 : -1)
  }
}
