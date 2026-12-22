import { ENEMY_TEX } from '../../art/enemyArt'
import { burst } from '../../systems/fx'
import type { Enemy, EnemyDef } from '../enemies/Enemy'
import { BossBase } from './BossBase'
import type { BossContext } from './BossBase'
import { AttackDeck, CAPTAIN_MOVES } from './bossLogic'
import type { BossPhase, CaptainAttack } from './bossLogic'
import type { MidBossKind } from '../../levels/tiled'
import { PUFFER } from './AnglerKing'
import { COG } from './MechanicalCuckoo'
import { FOG_ORB } from './MistSpirit'
import { ORB } from './OwlMagician'
import { TUMBLEWEED } from './Rattlesnake'
import { SmallSnowball, SNOWBALL } from './SnowBear'

interface Skin {
  name: string
  /** 沿用一般敵人的圖放大；w / h 是碰撞盒 */
  body: Pick<EnemyDef, 'texture' | 'scale' | 'w' | 'h'>
  /** 丟出來的小東西（可套） */
  ball: EnemyDef
  /** 落地揚起的塵土 */
  dust: number[]
  /** 染色（暗影隊長沿用別的敵人圖） */
  tint?: number
}

/** 每個世界一種外型，招式都一樣。 */
const SKINS: Record<MidBossKind, Skin> = {
  spriteCaptain: {
    name: '雪球精靈隊長',
    body: { texture: ENEMY_TEX.snowSprite, scale: 2.2, w: 44, h: 46 },
    ball: SNOWBALL,
    dust: [0xffffff, 0xd8f4ff],
  },
  cactusCaptain: {
    name: '仙人掌隊長',
    body: { texture: ENEMY_TEX.cactusGunner, scale: 2, w: 40, h: 56 },
    ball: TUMBLEWEED,
    dust: [0xffe2a0, 0xd08a4e],
  },
  beaverCaptain: {
    name: '海狸大隊長',
    body: { texture: ENEMY_TEX.beaverForeman, scale: 2, w: 50, h: 52 },
    ball: ORB,
    dust: [0xb8f09a, 0x97754f],
  },
  urchinCaptain: {
    name: '海膽隊長',
    body: { texture: ENEMY_TEX.spikyUrchin, scale: 2.4, w: 46, h: 46 },
    ball: PUFFER,
    dust: [0xffffff, 0xff9fb5],
  },
  clockCaptain: {
    name: '齒輪隊長',
    body: { texture: ENEMY_TEX.gearSoldier, scale: 2.2, w: 48, h: 56 },
    ball: COG,
    dust: [0xfff3b0, 0xd9a05b],
  },
  shadowCaptain: {
    name: '暗影隊長',
    body: { texture: ENEMY_TEX.snowSprite, scale: 2.2, w: 44, h: 46 },
    ball: FOG_ORB,
    dust: [0x9a6ad8, 0xd9b0ff],
    tint: 0x9a80f0,
  },
}

const MAX_HP = 14
const INTRO_TIME = 1.4
const QUICK_INTRO_TIME = 0.4
const WINDUP: Record<CaptainAttack, number> = { hops: 0.45, slam: 0.6, spray: 0.5, rush: 0.8 }
const REST: Record<BossPhase, number> = { 1: 1, 2: 0.6 }
const HOPS: Record<BossPhase, number> = { 1: 2, 2: 3 }
const HOP_VELOCITY = 300
const HOP_VX_MAX = 120
const SLAM_VELOCITY = 400
const SLAM_VX_MAX = 170
const RUSH_SPEED = 230
const RECOVER = 0.8
const MAX_MINIONS = 2
const WINDUP_TINT = 0xffd9b8
const SHADOW_WINDUP_TINT = 0xff8ad0

type State = 'intro' | 'rest' | 'windup' | 'hop' | 'rush'

/**
 * 小頭目隊長（每個世界換外型，見 SKINS）。丟一顆小球（可套）再朝玩家連跳兩下，每隔一招穿插：
 * 高高跳起重壓、震出兩道貼地的震波／一次拋出三顆彈。血量剩一半：休息變短、連跳三下，還會先畫預告線再衝過整個場地。
 */
export class SpriteCaptain extends BossBase {
  private state: State = 'intro'
  private timer: number
  private attack: CaptainAttack = 'hops'
  private readonly deck = new AttackDeck(CAPTAIN_MOVES, 2)
  private readonly floorY: number
  private hopsLeft = 0
  private airborne = false
  private minions: Enemy[] = []
  private readonly skin: Skin

  constructor(ctx: BossContext, kind: MidBossKind, x: number, feetY: number, quick: boolean) {
    const skin = SKINS[kind]
    const def: EnemyDef = { ...skin.body, hp: 999, speed: 0, grabbable: false, drop: 'star' }
    super(ctx, x, feetY, def, { name: skin.name, maxHp: MAX_HP })
    this.skin = skin
    this.floorY = feetY
    this.timer = quick ? QUICK_INTRO_TIME : INTRO_TIME
  }

  protected tick(dt: number) {
    this.timer -= dt
    this.minions = this.minions.filter((m) => m.alive)
    if (this.skin.tint && !this.sprite.isTinted) this.sprite.setTint(this.skin.tint)
    const b = this.body
    if (this.state !== 'hop' && this.state !== 'rush') b.velocity.x = 0

    switch (this.state) {
      case 'intro':
        if (this.timer > 0) break
        this.endIntro()
        this.enter('rest', REST[this.phase])
        break
      case 'rest':
        this.facePlayer()
        if (this.timer > 0) break
        this.attack = this.deck.next(this.phase)
        if (this.attack === 'rush') this.markLine(this.floorY - 4)
        this.sprite.setTint(this.skin.tint ? SHADOW_WINDUP_TINT : WINDUP_TINT) // 預告：要出招了
        this.enter('windup', WINDUP[this.attack])
        break
      case 'windup':
        if (this.timer > 0) break
        this.sprite.clearTint()
        this.fire()
        break
      case 'hop':
        if (!b.blocked.down) this.airborne = true
        else if (this.airborne) this.land()
        break
      case 'rush':
        b.velocity.x = this.dir * RUSH_SPEED
        if (this.dir > 0 ? b.blocked.right : b.blocked.left) {
          this.bossCtx.shake(250, 0.01)
          this.enter('rest', REST[this.phase] + RECOVER) // 撞牆暈一下
        }
        break
    }
  }

  protected onPhase() {}

  protected onDefeat() {
    for (const m of this.minions) m.destroy()
    this.minions = []
  }

  private enter(state: State, time: number) {
    this.state = state
    this.timer = time
  }

  private get shot() {
    return { radius: 6, color: this.skin.dust[0], stroke: this.skin.dust[1] }
  }

  private fire() {
    switch (this.attack) {
      case 'hops':
        this.throwBall()
        this.hopsLeft = HOPS[this.phase]
        this.hop(HOP_VELOCITY, HOP_VX_MAX)
        break
      case 'slam':
        this.hopsLeft = 1
        this.hop(SLAM_VELOCITY, SLAM_VX_MAX)
        break
      case 'spray': {
        const x = this.body.center.x + this.playerDx()
        for (const dx of [-70, 0, 70]) this.lob(x + dx, this.floorY, this.shot)
        this.enter('rest', REST[this.phase] + RECOVER)
        break
      }
      case 'rush':
        this.clearMarks()
        this.enter('rush', 0)
        break
    }
  }

  private facePlayer() {
    this.dir = this.playerDx() > 0 ? 1 : -1
  }

  private throwBall() {
    if (this.minions.length >= MAX_MINIONS) return
    const { x, y } = this.body.center
    const ball = new SmallSnowball(this.bossCtx, x + this.dir * 26, y - 6, this.skin.ball, [
      x - 400,
      x + 400,
    ])
    ball.launch(this.dir * 110, -230)
    this.bossCtx.addEnemy(ball)
    this.minions.push(ball)
  }

  private hop(velocity: number, maxVx: number) {
    this.hopsLeft--
    this.airborne = false
    this.facePlayer()
    this.leapAtPlayer(velocity, maxVx)
    this.enter('hop', 0)
  }

  private land() {
    const b = this.body
    this.bossCtx.shake(180, 0.007)
    burst(this.bossCtx.scene, b.center.x, b.bottom, {
      count: 8,
      colors: this.skin.dust,
      spread: 34,
    })
    if (this.attack === 'slam') this.shockwaves(this.floorY, this.shot)
    if (this.hopsLeft > 0) this.hop(HOP_VELOCITY, HOP_VX_MAX)
    else this.enter('rest', REST[this.phase])
  }
}
