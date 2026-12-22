import type Phaser from 'phaser'
import { BOSS_TEX } from '../../art/bossArt'
import { burst } from '../../systems/fx'
import type { Enemy, EnemyDef } from '../enemies/Enemy'
import { EnemyProjectile } from '../enemies/EnemyProjectile'
import { BossBase } from './BossBase'
import type { BossContext } from './BossBase'
import { AttackDeck, CUCKOO_MOVES, CUCKOO_PHASES, dartAngles } from './bossLogic'
import type { CuckooAttack } from './bossLogic'
import { SmallSnowball } from './SnowBear'

const CUCKOO: EnemyDef = {
  texture: BOSS_TEX.mechanicalCuckoo,
  w: 56,
  h: 44,
  hp: 999,
  speed: 0,
  grabbable: false,
  drop: 'star',
}

export const COG: EnemyDef = {
  texture: BOSS_TEX.cogOrb,
  w: 14,
  h: 14,
  hp: 1,
  speed: 46,
  grabbable: true,
  drop: 'star',
}

const MAX_HP = 26
const WALL = 16
const INTRO_TIME = 2.2
const QUICK_INTRO_TIME = 0.5
const WINDUP = { chime: 0.6, swoop: 0.9, gears: 0.7, clock: 0.7, bombs: 1 }
const RECOVER = 0.8
const SWOOP_RECOVER = 1.1
const MAX_MINIONS = 3
const NOTE_SPEED = 150
const NOTE_SPREAD = 0.7
const GEAR_SPEEDS = [95, 135]
const GEAR_GAP = 0.8
const NOTE = { radius: 4, color: 0xffe58a, stroke: 0x7a5230 }
const BOMB = { radius: 7, color: 0xd9a05b, stroke: 0x3a2a20 }
/** 繞圈音符：一圈幾顆、隔多久一顆 */
const CLOCK_NOTES = 14
const CLOCK_GAP = 0.1
/** 投彈：飛過上空的速度、隔多久丟一顆 */
const BOMB_SPEED = 230
const BOMB_GAP = 0.32
/** 身體中心離地的高度（懸浮時） */
const HOVER = 40
const DESCEND_SPEED = 130
const WINDUP_TINT = 0xffe7b0

type State = 'intro' | 'rest' | 'windup' | 'swooping' | 'bombing' | 'recover'

/**
 * 機械布穀鳥（W5 BOSS）。懸浮在場地裡：報時（扇形音符＋變出可套的齒輪球）、鎖定玩家的高度先畫一條預告線
 * 再橫衝過場地、兩邊的牆縫各滾出齒輪貼地滾過來（跳過去）、像時針一樣繞著身體一顆顆射出音符。
 * 血量剩一半進入第二階段：休息變短、音符變多、俯衝更快、每邊滾兩顆齒輪、一次變兩顆齒輪球，
 * 還會升空飛過場地沿路投彈。
 * 打倒牠的辦法：套住齒輪球、吐成星星射向牠。
 */
export class MechanicalCuckoo extends BossBase {
  private state: State = 'intro'
  private timer: number
  private attack: CuckooAttack = 'chime'
  private readonly deck = new AttackDeck(CUCKOO_MOVES)
  private minions: Enemy[] = []
  private landed = false
  private swoopY = 0
  private bombWait = 0
  private bob = 0
  private line?: Phaser.GameObjects.Rectangle
  private readonly floorY: number

  constructor(ctx: BossContext, x: number, feetY: number, quick: boolean) {
    super(ctx, x, feetY, CUCKOO, { name: '機械布穀鳥', maxHp: MAX_HP })
    this.floorY = feetY
    this.timer = quick ? QUICK_INTRO_TIME : INTRO_TIME
    this.body.setAllowGravity(false)
    this.body.reset(x, ctx.arena.y - 60 - CUCKOO.h / 2)
    this.body.velocity.y = DESCEND_SPEED // 從鐘面上方「咕咕」地飛下來登場
    // 起點在世界上緣之外：入場期間要關掉邊界碰撞，否則會被卡在頂端、速度歸零
    this.body.setCollideWorldBounds(false)
  }

  protected tick(dt: number) {
    this.timer -= dt
    this.bob += dt
    this.minions = this.minions.filter((m) => m.alive)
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
            colors: [0xffffff, 0xffe7b0],
            spread: 40,
          })
        }
        if (this.landed && this.timer <= 0) {
          this.endIntro()
          this.enter('rest', CUCKOO_PHASES[this.phase].rest)
        }
        break
      case 'rest':
        this.hover(hoverY)
        this.facePlayer()
        if (this.timer <= 0) this.startWindup()
        break
      case 'windup':
        if (this.attack === 'swoop') {
          this.approachY(this.swoopY)
          this.line?.setAlpha(Math.floor(this.timer * 10) % 2 ? 0.35 : 0.9)
        } else this.hover(this.attack === 'bombs' ? this.bombY : hoverY)
        if (this.timer <= 0) this.fire()
        break
      case 'swooping': {
        const hitWall = this.dir > 0 ? b.blocked.right : b.blocked.left
        b.velocity.x = this.dir * CUCKOO_PHASES[this.phase].swoopSpeed
        this.approachY(this.swoopY)
        if (hitWall) this.endSwoop()
        break
      }
      case 'bombing':
        b.velocity.x = this.dir * BOMB_SPEED
        this.approachY(this.bombY)
        if ((this.bombWait -= dt) <= 0) {
          this.bombWait = BOMB_GAP
          this.shoot(b.center.x, b.bottom, { vx: 0, vy: 0, gravity: 420, look: BOMB })
        }
        if (this.dir > 0 ? b.blocked.right : b.blocked.left) this.endSwoop()
        break
      case 'recover':
        this.hover(hoverY)
        if (this.timer <= 0) this.enter('rest', CUCKOO_PHASES[this.phase].rest)
        break
    }
  }

  protected onPhase() {
    this.sprite.setTint(0xffd27a)
    this.bossCtx.scene.time.delayedCall(300, () => this.alive && this.sprite.clearTint())
  }

  protected onDefeat() {
    this.clearAttacks()
    this.body.setAllowGravity(true)
  }

  destroy() {
    this.clearAttacks()
    super.destroy()
  }

  private clearAttacks() {
    for (const m of this.minions) m.destroy()
    this.minions = []
    this.line?.destroy()
    this.line = undefined
  }

  /** 投彈時飛的高度 */
  private get bombY() {
    return this.bossCtx.arena.y + 70
  }

  private enter(state: State, time: number) {
    this.state = state
    this.timer = time
  }

  private facePlayer() {
    const p = this.bossCtx.nearestPlayer(this.body.center)
    if (p) this.dir = p.x + p.w / 2 > this.body.center.x ? 1 : -1
  }

  /** 朝指定高度飛過去（垂直速度與距離成正比，不會抖）。 */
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
    if (this.attack === 'swoop') this.markSwoop()
    this.sprite.setTint(WINDUP_TINT) // 預告：要出招了
    this.enter('windup', WINDUP[this.attack])
  }

  /** 俯衝預告：鎖定玩家當下的高度，畫一條橫貫場地的線。 */
  private markSwoop() {
    const { arena } = this.bossCtx
    const p = this.bossCtx.nearestPlayer(this.body.center)
    const py = p ? p.y + p.h / 2 : this.floorY - HOVER
    this.swoopY = Math.max(arena.y + 50, Math.min(this.floorY - 26, py))
    this.line = this.bossCtx.scene.add
      .rectangle(arena.x + arena.w / 2, this.swoopY, arena.w - WALL * 2, 6, 0xff7a7a, 0.6)
      .setDepth(5)
  }

  private fire() {
    this.sprite.clearTint()
    const cfg = CUCKOO_PHASES[this.phase]
    switch (this.attack) {
      case 'chime':
        this.shootNotes(cfg.notes)
        for (let i = 0; i < cfg.orbs; i++) this.conjureCog(i)
        this.enter('recover', RECOVER)
        break
      case 'swoop':
        this.line?.destroy()
        this.line = undefined
        this.enter('swooping', 0)
        break
      case 'gears':
        this.rollGears(cfg.gears)
        this.enter('recover', RECOVER + 0.6 + (cfg.gears - 1) * GEAR_GAP)
        break
      case 'clock':
        this.sweepNotes()
        this.enter('recover', RECOVER + CLOCK_NOTES * CLOCK_GAP)
        break
      case 'bombs':
        this.bombWait = 0
        this.enter('bombing', 0)
        break
    }
  }

  private endSwoop() {
    this.bossCtx.shake(300, 0.012)
    const b = this.body
    burst(this.bossCtx.scene, b.center.x, b.center.y, {
      count: 8,
      colors: [0xffffff, 0xffe7b0],
      spread: 30,
    })
    this.enter('recover', SWOOP_RECOVER)
  }

  /** 從 12 點鐘方向開始順時針轉一圈；第二階段兩根指針一起轉。 */
  private sweepNotes() {
    const hands = this.phase === 2 ? 2 : 1
    for (let i = 0; i < CLOCK_NOTES; i++)
      this.later(i * CLOCK_GAP, () => {
        for (let h = 0; h < hands; h++) {
          const a = (i / CLOCK_NOTES + h / hands) * Math.PI * 2 - Math.PI / 2
          this.shoot(this.body.center.x, this.body.center.y, {
            vx: Math.cos(a) * NOTE_SPEED,
            vy: Math.sin(a) * NOTE_SPEED,
            look: NOTE,
          })
        }
      })
  }

  /** 音符扇形：從嘴巴射出，瞄著玩家、左右各散開一點。 */
  private shootNotes(count: number) {
    const muzzle = { x: this.body.center.x + this.dir * 28, y: this.body.center.y - 8 }
    const p = this.bossCtx.nearestPlayer(this.body.center)
    const aim = p
      ? Math.atan2(p.y + p.h / 2 - muzzle.y, p.x + p.w / 2 - muzzle.x)
      : this.dir > 0
        ? 0
        : Math.PI
    for (const a of dartAngles(aim, count, NOTE_SPREAD)) {
      new EnemyProjectile(this.bossCtx, {
        ...muzzle,
        vx: Math.cos(a) * NOTE_SPEED,
        vy: Math.sin(a) * NOTE_SPEED,
        gravity: 0,
        ...NOTE,
        life: 3.5,
      })
    }
  }

  /** 兩邊牆縫各滾出 count 顆齒輪（左右速度不同，會在場地中間錯身），貼著地面滾，要跳過去。 */
  private rollGears(count: number) {
    const { arena } = this.bossCtx
    for (let i = 0; i < count; i++)
      this.bossCtx.scene.time.delayedCall(i * GEAR_GAP * 1000, () => {
        if (!this.alive) return
        ;([1, -1] as const).forEach((side, k) => {
          new EnemyProjectile(this.bossCtx, {
            x: side > 0 ? arena.x + WALL + 8 : arena.x + arena.w - WALL - 8,
            y: this.floorY - 7,
            vx: side * GEAR_SPEEDS[k],
            vy: 0,
            gravity: 0,
            radius: 7,
            color: 0xd9a05b,
            stroke: 0x3a2a20,
            life: 6,
          })
        })
      })
  }

  private conjureCog(i: number) {
    if (this.minions.length >= MAX_MINIONS) return
    const { x, y } = this.body.center
    const ball = new SmallSnowball(this.bossCtx, x + this.dir * 30, y - 6, COG, [x - 400, x + 400])
    ball.launch(this.dir * (70 + i * 55), -230)
    this.bossCtx.addEnemy(ball)
    this.minions.push(ball)
  }
}
