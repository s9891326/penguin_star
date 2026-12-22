import type Phaser from 'phaser'
import { BOSS_TEX } from '../../art/bossArt'
import { burst } from '../../systems/fx'
import type { Enemy, EnemyDef } from '../enemies/Enemy'
import { EnemyProjectile } from '../enemies/EnemyProjectile'
import { BossBase } from './BossBase'
import type { BossContext } from './BossBase'
import { AttackDeck, dartAngles, icicleXs, OWL_MOVES, OWL_PHASES } from './bossLogic'
import type { OwlAttack } from './bossLogic'
import { SmallSnowball } from './SnowBear'

const OWL: EnemyDef = {
  texture: BOSS_TEX.owlMagician,
  w: 40,
  h: 56,
  hp: 999,
  speed: 0,
  grabbable: false,
  drop: 'star',
}

export const ORB: EnemyDef = {
  texture: BOSS_TEX.magicOrb,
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
const WINDUP = { cards: 0.6, vanish: 0.7, feathers: 0.8, gale: 0.8, blink: 0.7 }
const RECOVER = 0.8
const SLAM_RECOVER = 1.1
const VANISH_TIME = 0.8
/** 連續俯衝時，第二次起消失得比較短 */
const BLINK_TIME = 0.6
const BLINK_DIVES = 3
const FEATHER = { radius: 4, color: 0xe8dcf5, stroke: 0x6f55a8 }
const GALE_SPEED = 180
const MAX_MINIONS = 3
const CARD_SPEED = 160
const CARD_SPREAD = 0.7
const WINDUP_TINT = 0xe0cfff

type State = 'intro' | 'rest' | 'windup' | 'recover' | 'vanish' | 'dive'

/**
 * 貓頭鷹魔術師（W3 BOSS）。甩魔術牌扇形（同時變出可套的魔法球）、消失後從頭頂俯衝砸下（地上先有預告圈）、
 * 羽毛雨從天花板落下、羽毛從場地另一頭高低交錯地橫掃過來。血量剩一半進入第二階段：休息變短、
 * 牌更多、俯衝更快、羽毛更密、兩顆魔法球，還會連續俯衝三次。
 * 打倒牠的辦法：套住魔法球、吐成星星射向牠；消失時打不到牠、也碰不傷人。
 */
export class OwlMagician extends BossBase {
  private state: State = 'intro'
  private timer: number
  private attack: OwlAttack = 'cards'
  private readonly deck = new AttackDeck(OWL_MOVES)
  private minions: Enemy[] = []
  private mark?: Phaser.GameObjects.Ellipse
  private diveX = 0
  private divesLeft = 0
  private landed = false
  private readonly floorY: number

  constructor(ctx: BossContext, x: number, feetY: number, quick: boolean) {
    super(ctx, x, feetY, OWL, { name: '貓頭鷹魔術師', maxHp: MAX_HP })
    this.floorY = feetY
    this.timer = quick ? QUICK_INTRO_TIME : INTRO_TIME
    this.body.reset(x, ctx.arena.y - 60 - OWL.h / 2)
  }

  /** 消失期間不傷人。 */
  get harmful() {
    return super.harmful && this.state !== 'vanish'
  }

  /** 消失期間打不到。 */
  damage(amount: number) {
    if (this.state === 'vanish') return
    super.damage(amount)
  }

  protected tick(dt: number) {
    this.timer -= dt
    this.minions = this.minions.filter((m) => m.alive)
    const b = this.body

    switch (this.state) {
      case 'intro':
        if (!this.landed && b.blocked.down) {
          this.landed = true
          this.bossCtx.shake(400, 0.014)
          burst(this.bossCtx.scene, b.center.x, b.bottom, {
            count: 10,
            colors: [0xe8dcf5, 0xb59ae0],
            spread: 40,
          })
        }
        if (this.landed && this.timer <= 0) {
          this.endIntro()
          this.enter('rest', OWL_PHASES[this.phase].rest)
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
      case 'vanish':
        b.velocity.set(0, 0)
        this.mark?.setAlpha(Math.floor(this.timer * 10) % 2 ? 0.35 : 1)
        if (this.timer <= 0) this.startDive()
        break
      case 'dive':
        if (b.blocked.down) this.slam()
        break
      case 'recover':
        b.velocity.x = 0
        if (this.timer <= 0) this.enter('rest', OWL_PHASES[this.phase].rest)
        break
    }
  }

  protected onPhase() {
    this.sprite.setTint(0xe0b8ff)
    this.bossCtx.scene.time.delayedCall(300, () => this.alive && this.sprite.clearTint())
  }

  protected onDefeat() {
    this.mark?.destroy()
    this.mark = undefined
    this.sprite.setAlpha(1)
    this.body.setAllowGravity(true)
    for (const m of this.minions) m.destroy()
    this.minions = []
  }

  destroy() {
    this.mark?.destroy()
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
    const cfg = OWL_PHASES[this.phase]
    switch (this.attack) {
      case 'cards':
        this.throwCards(cfg.cards)
        for (let i = 0; i < cfg.orbs; i++) this.conjureOrb(i)
        this.enter('recover', RECOVER)
        break
      case 'vanish':
      case 'blink':
        this.divesLeft = this.attack === 'blink' ? BLINK_DIVES : 1
        this.startVanish(VANISH_TIME)
        break
      case 'gale':
        this.gale(cfg.gale)
        this.enter('recover', RECOVER + cfg.gale * 0.4)
        break
      case 'feathers': {
        const { arena } = this.bossCtx
        const xs = icicleXs(
          arena.x + WALL + 8,
          arena.x + arena.w - WALL - 8,
          cfg.feathers,
          Math.random,
        )
        for (const x of xs)
          new EnemyProjectile(this.bossCtx, {
            x,
            y: arena.y + 6,
            vx: 0,
            vy: 80,
            gravity: 240,
            ...FEATHER,
            life: 4,
          })
        this.enter('recover', RECOVER + 0.8)
        break
      }
    }
  }

  /** 消失：貓頭鷹隱形，地上先出現預告圈（鎖定當下玩家站的位置）。 */
  private startVanish(seconds: number) {
    this.divesLeft--
    const { arena } = this.bossCtx
    const p = this.bossCtx.nearestPlayer(this.body.center)
    const px = p ? p.x + p.w / 2 : this.body.center.x
    this.diveX = Math.max(arena.x + WALL + 24, Math.min(arena.x + arena.w - WALL - 24, px))
    this.sprite.setAlpha(0)
    this.body.setAllowGravity(false)
    this.body.velocity.set(0, 0)
    burst(this.bossCtx.scene, this.body.center.x, this.body.center.y, {
      count: 8,
      colors: [0xe8dcf5, 0xb59ae0, 0xffffff],
      spread: 28,
      star: true,
    })
    this.mark = this.bossCtx.scene.add
      .ellipse(this.diveX, this.floorY - 1, 44, 8, 0xb59ae0)
      .setStrokeStyle(1.5, 0x3a2a20)
      .setDepth(5)
    this.enter('vanish', seconds)
  }

  /** 從預告圈正上方現身，一路砸下去。 */
  private startDive() {
    this.mark?.destroy()
    this.mark = undefined
    this.body.reset(this.diveX, this.bossCtx.arena.y + OWL.h / 2)
    this.body.setAllowGravity(true)
    this.sprite.setAlpha(1)
    this.body.velocity.set(0, OWL_PHASES[this.phase].diveSpeed)
    this.state = 'dive'
  }

  private slam() {
    this.bossCtx.shake(350, 0.013)
    const b = this.body
    burst(this.bossCtx.scene, b.center.x, b.bottom, {
      count: 10,
      colors: [0xe8dcf5, 0xb59ae0],
      spread: 36,
    })
    if (this.divesLeft > 0) this.startVanish(BLINK_TIME)
    else this.enter('recover', SLAM_RECOVER)
  }

  /** 橫掃的羽毛：從離玩家比較遠的牆飛過來，一低一高交錯（低的跳過去，高的別跳）。 */
  private gale(count: number) {
    const { arena } = this.bossCtx
    const px = this.body.center.x + this.playerDx()
    const dir = px > arena.x + arena.w / 2 ? 1 : -1
    const x = dir > 0 ? arena.x + WALL + 6 : arena.x + arena.w - WALL - 6
    for (let i = 0; i < count; i++)
      this.later(i * 0.4, () =>
        this.shoot(x, this.floorY - (i % 2 ? 58 : 12), {
          vx: dir * GALE_SPEED,
          vy: 0,
          look: FEATHER,
        }),
      )
  }

  /** 魔術牌扇形：瞄著玩家，左右各散開一點。 */
  private throwCards(count: number) {
    const b = this.body
    const muzzle = { x: b.center.x + this.dir * 24, y: b.center.y - 8 }
    const p = this.bossCtx.nearestPlayer(this.body.center)
    const aim = p
      ? Math.atan2(p.y + p.h / 2 - muzzle.y, p.x + p.w / 2 - muzzle.x)
      : this.dir > 0
        ? 0
        : Math.PI
    for (const a of dartAngles(aim, count, CARD_SPREAD)) {
      new EnemyProjectile(this.bossCtx, {
        ...muzzle,
        vx: Math.cos(a) * CARD_SPEED,
        vy: Math.sin(a) * CARD_SPEED,
        gravity: 0,
        radius: 3.5,
        color: 0xfff3b0,
        stroke: 0x6f55a8,
        life: 3,
      })
    }
  }

  private conjureOrb(i: number) {
    if (this.minions.length >= MAX_MINIONS) return
    const { x, y } = this.body.center
    const ball = new SmallSnowball(this.bossCtx, x + this.dir * 26, y - 10, ORB, [x - 400, x + 400])
    ball.launch(this.dir * (70 + i * 55), -230)
    this.bossCtx.addEnemy(ball)
    this.minions.push(ball)
  }
}
