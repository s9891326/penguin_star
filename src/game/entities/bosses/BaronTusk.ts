import type Phaser from 'phaser'
import { BOSS_TEX } from '../../art/bossArt'
import { burst } from '../../systems/fx'
import type { Enemy, EnemyDef } from '../enemies/Enemy'
import { EnemyProjectile } from '../enemies/EnemyProjectile'
import { BossBase } from './BossBase'
import type { BossContext } from './BossBase'
import { AttackDeck, BARON_MOVES, BARON_PHASES } from './bossLogic'
import type { BaronAttack } from './bossLogic'
import { SmallSnowball } from './SnowBear'

const BARON: EnemyDef = {
  texture: BOSS_TEX.baronTusk,
  w: 50,
  h: 56,
  hp: 999,
  speed: 0,
  grabbable: false,
  drop: 'star',
}

/** 海盜小兵：走向玩家的小敵人，套得住，吐成星星打男爵。 */
const PIRATE: EnemyDef = {
  texture: BOSS_TEX.pirate,
  w: 14,
  h: 16,
  hp: 1,
  speed: 52,
  grabbable: true,
  drop: 'star',
}

const MAX_HP = 28
const WALL = 16
const INTRO_TIME = 2.2
const QUICK_INTRO_TIME = 0.5
const WINDUP = { summon: 0.7, charge: 0.9, anchor: 0.6, stomp: 0.6, cannon: 0.7 }
const RECOVER = 0.9
/** 衝撞撞牆後暈一下：玩家反擊的空檔 */
const STUN = 1.5
const MAX_MINIONS = 3
const STOMP_VELOCITY = 340
const STOMP_VX_MAX = 180
const SHOCK = { radius: 7, color: 0x9fd4ee, stroke: 0x3a2a20 }
/** 砲擊：幾發、隔多久一發 */
const CANNON_SHOTS = 5
const CANNON_GAP = 0.5
const CANNONBALL = { radius: 9, color: 0x3a3d4d, stroke: 0x1a1b24 }
const ANCHOR_GRAVITY = 520
const ANCHOR_AIRTIME = 1.1
const ANCHOR_SPREAD = 70
const WINDUP_TINT = 0xffd0c0

type State = 'intro' | 'rest' | 'windup' | 'charging' | 'stomping' | 'recover'

/**
 * 海象男爵（W6 第一戰）。吹哨召喚海盜小兵（可套）、先畫出衝撞路線再衝過整個場地（跳過去；撞牆後會暈一下）、
 * 拋出冰錨（拋物線砸向玩家）、跳起來重踩震出兩道冰浪。血量剩一半進入第二階段：
 * 休息變短、衝得更快、一次叫兩個小兵、丟三個冰錨、冰浪連來兩波，還會叫船砲追著人打。
 */
export class BaronTusk extends BossBase {
  private state: State = 'intro'
  private timer: number
  private attack: BaronAttack = 'summon'
  private readonly deck = new AttackDeck(BARON_MOVES)
  private minions: Enemy[] = []
  private landed = false
  private airborne = false
  private line?: Phaser.GameObjects.Rectangle
  private readonly floorY: number

  constructor(ctx: BossContext, x: number, feetY: number, quick: boolean) {
    super(ctx, x, feetY, BARON, { name: '海象男爵', maxHp: MAX_HP })
    this.floorY = feetY
    this.timer = quick ? QUICK_INTRO_TIME : INTRO_TIME
    // 從畫面上方跳下來登場
    this.body.setCollideWorldBounds(false)
    this.body.reset(x, ctx.arena.y - 60 - BARON.h / 2)
  }

  protected tick(dt: number) {
    this.timer -= dt
    this.minions = this.minions.filter((m) => m.alive)
    const b = this.body

    switch (this.state) {
      case 'intro':
        if (!this.landed && b.blocked.down) {
          this.landed = true
          b.setCollideWorldBounds(true)
          this.bossCtx.shake(400, 0.014)
          burst(this.bossCtx.scene, b.center.x, b.bottom, {
            count: 10,
            colors: [0xffffff, 0xd8f4ff],
            spread: 40,
          })
        }
        if (this.landed && this.timer <= 0) {
          this.endIntro()
          this.enter('rest', BARON_PHASES[this.phase].rest)
        }
        break
      case 'rest':
        b.velocity.x = 0
        this.facePlayer()
        if (this.timer <= 0) this.startWindup()
        break
      case 'windup':
        b.velocity.x = 0
        this.line?.setAlpha(Math.floor(this.timer * 10) % 2 ? 0.35 : 0.9)
        if (this.timer <= 0) this.fire()
        break
      case 'charging':
        b.velocity.x = this.dir * BARON_PHASES[this.phase].chargeSpeed
        if (this.dir > 0 ? b.blocked.right : b.blocked.left) this.crash()
        break
      case 'stomping':
        if (!b.blocked.down) this.airborne = true
        else if (this.airborne) this.stomp()
        break
      case 'recover':
        b.velocity.x = 0
        if (this.timer <= 0) this.enter('rest', BARON_PHASES[this.phase].rest)
        break
    }
  }

  protected onPhase() {
    this.sprite.setTint(0xff9d8a)
    this.bossCtx.scene.time.delayedCall(300, () => this.alive && this.sprite.clearTint())
  }

  protected onDefeat() {
    this.clearAttacks()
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
    if (this.attack === 'charge') {
      const { arena } = this.bossCtx
      this.line = this.bossCtx.scene.add
        .rectangle(arena.x + arena.w / 2, this.floorY - 4, arena.w - WALL * 2, 6, 0xff7a7a, 0.6)
        .setDepth(5)
    }
    this.sprite.setTint(WINDUP_TINT) // 預告：要出招了
    this.enter('windup', WINDUP[this.attack])
  }

  private fire() {
    this.sprite.clearTint()
    const cfg = BARON_PHASES[this.phase]
    switch (this.attack) {
      case 'summon':
        for (let i = 0; i < cfg.pirates; i++) this.summon(i)
        this.enter('recover', RECOVER)
        break
      case 'charge':
        this.line?.destroy()
        this.line = undefined
        this.enter('charging', 0)
        break
      case 'anchor':
        this.throwAnchors(cfg.anchors)
        this.enter('recover', RECOVER + 0.5)
        break
      case 'stomp':
        this.leapAtPlayer(STOMP_VELOCITY, STOMP_VX_MAX)
        this.airborne = false
        this.enter('stomping', 0)
        break
      case 'cannon':
        // 每一發都打當下站的位置：一直走就打不到
        for (let i = 0; i < CANNON_SHOTS; i++)
          this.later(i * CANNON_GAP, () =>
            this.strike(this.body.center.x + this.playerDx(), this.floorY, CANNONBALL),
          )
        this.enter('recover', RECOVER + CANNON_SHOTS * CANNON_GAP)
        break
    }
  }

  private stomp() {
    const b = this.body
    b.velocity.x = 0
    this.bossCtx.shake(350, 0.014)
    burst(this.bossCtx.scene, b.center.x, b.bottom, {
      count: 12,
      colors: [0xffffff, 0x9fd4ee],
      spread: 44,
    })
    this.shockwaves(this.floorY, SHOCK)
    if (this.phase === 2) this.later(0.55, () => this.shockwaves(this.floorY, SHOCK))
    this.enter('recover', RECOVER + 0.3)
  }

  private crash() {
    this.bossCtx.shake(350, 0.014)
    const b = this.body
    burst(this.bossCtx.scene, b.center.x + this.dir * 30, b.center.y, {
      count: 10,
      colors: [0xffffff, 0xffd96b],
      star: true,
      spread: 34,
    })
    this.enter('recover', STUN)
  }

  /** 冰錨：拋物線丟向玩家現在的位置，多丟的幾個往兩旁散開。 */
  private throwAnchors(count: number) {
    const from = { x: this.body.center.x + this.dir * 20, y: this.body.top + 6 }
    const p = this.bossCtx.nearestPlayer(this.body.center)
    const tx = p ? p.x + p.w / 2 : from.x + this.dir * 150
    for (let i = 0; i < count; i++) {
      const offset = (i - (count - 1) / 2) * ANCHOR_SPREAD
      const dy = this.floorY - 8 - from.y
      new EnemyProjectile(this.bossCtx, {
        ...from,
        vx: (tx + offset - from.x) / ANCHOR_AIRTIME,
        vy: (dy - (ANCHOR_GRAVITY * ANCHOR_AIRTIME ** 2) / 2) / ANCHOR_AIRTIME,
        gravity: ANCHOR_GRAVITY,
        radius: 8,
        color: 0x9fd4ee,
        stroke: 0x3a2a20,
        life: 3,
        texture: BOSS_TEX.anchor,
      })
    }
  }

  private summon(i: number) {
    if (this.minions.length >= MAX_MINIONS) return
    const { x, y } = this.body.center
    const pirate = new SmallSnowball(this.bossCtx, x + this.dir * 34, y - 6, PIRATE, [
      x - 400,
      x + 400,
    ])
    pirate.launch(this.dir * (70 + i * 55), -230)
    this.bossCtx.addEnemy(pirate)
    this.minions.push(pirate)
  }
}
