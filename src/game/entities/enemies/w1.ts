import { ENEMY_TEX } from '../../art/enemyArt'
import type { Rect } from '../playerLogic'
import { Enemy } from './Enemy'
import type { EnemyContext, EnemyDef } from './Enemy'
import { EnemyProjectile } from './EnemyProjectile'

/** W1 敵人：海豹寶寶、跳跳魚、火苗雞、雪球精靈。 */
export type W1Kind = 'seal' | 'jumpFish' | 'fireChick' | 'snowSprite'

export const PATROL_RANGE = 40

/** 海豹寶寶：慢慢走，沒有能力。 */
class SealBaby extends Enemy {
  protected behave() {
    this.patrolWalk()
  }
}

const SEAL: EnemyDef = {
  texture: ENEMY_TEX.seal,
  w: 26,
  h: 18,
  hp: 2,
  speed: 22,
  grabbable: true,
  drop: 'star',
}

const LEAP_SPEED = 380
const LEAP_INTERVAL = 1.8
/** 躲在水裡時不當作目標（冰息、星星都打不到）。 */
const HIDDEN: Rect = { x: -9999, y: -9999, w: 0, h: 0 }

/** 跳跳魚：定時從水裡躍出、畫一道拋物線再潛回去；在水裡看不到也打不到。位置 = 水中潛伏點。 */
class JumpFish extends Enemy {
  private airborne = false
  private wait = LEAP_INTERVAL
  private readonly homeX: number
  private readonly homeY: number

  constructor(ctx: EnemyContext, x: number, feetY: number, patrol: [number, number]) {
    super(ctx, x, feetY, FISH, patrol)
    this.homeX = x
    this.homeY = this.sprite.y
    this.hide()
  }

  get grabbable() {
    return this.airborne && !this.held
  }

  get harmful() {
    return this.airborne && !this.held && this.alive
  }

  bounds(): Rect {
    return this.airborne ? super.bounds() : HIDDEN
  }

  protected behave(dt: number) {
    if (!this.airborne) {
      this.wait -= dt
      if (this.wait <= 0) this.leap()
      return
    }
    // 回到水面下（或被打偏落在陸地上）就潛回原位
    if (this.body.blocked.down || (this.body.velocity.y > 0 && this.sprite.y >= this.homeY)) {
      this.hide()
      return
    }
    this.sprite.setFlipY(this.body.velocity.y > 0)
  }

  private leap() {
    this.airborne = true
    this.sprite.setVisible(true).setFlipY(false)
    this.body.setAllowGravity(true)
    this.body.setVelocity(0, -LEAP_SPEED)
  }

  private hide() {
    this.airborne = false
    this.wait = LEAP_INTERVAL
    this.sprite.setVisible(false)
    this.body.setAllowGravity(false)
    this.body.setVelocity(0, 0)
    this.body.reset(this.homeX, this.homeY)
  }
}

const FISH: EnemyDef = {
  texture: ENEMY_TEX.jumpFish,
  w: 12,
  h: 22,
  hp: 1,
  speed: 0,
  grabbable: true,
  drop: 'star',
}

const SHOOT_RANGE_X = 170
const SHOOT_RANGE_Y = 50
const WALK_TIME = 2.2
const AIM_TIME = 0.5
const RECOVER_TIME = 0.4

/** 會停下來瞄準、朝玩家丟東西的敵人（火苗雞 / 雪球精靈）。玩家不在範圍內時只是巡邏。 */
export abstract class Shooter extends Enemy {
  private phase: 'walk' | 'aim' | 'recover' = 'walk'
  private timer = WALK_TIME

  protected abstract shoot(): void

  protected behave(dt: number) {
    this.timer -= dt
    switch (this.phase) {
      case 'walk':
        this.patrolWalk()
        if (this.timer <= 0) {
          if (this.playerInRange()) this.startAim()
          else this.timer = 0.5
        }
        break
      case 'aim':
        this.body.velocity.x = 0
        if (this.timer <= 0) {
          this.sprite.clearTint()
          this.shoot()
          this.phase = 'recover'
          this.timer = RECOVER_TIME
        }
        break
      case 'recover':
        this.body.velocity.x = 0
        if (this.timer <= 0) {
          this.phase = 'walk'
          this.timer = WALK_TIME
        }
        break
    }
  }

  private playerInRange() {
    const p = this.ctx.nearestPlayer(this.body.center)
    if (!p) return false
    const b = this.body
    return (
      Math.abs(p.x + p.w / 2 - b.center.x) < SHOOT_RANGE_X &&
      Math.abs(p.y + p.h / 2 - b.center.y) < SHOOT_RANGE_Y
    )
  }

  private startAim() {
    const p = this.ctx.nearestPlayer(this.body.center)
    if (p) this.dir = p.x + p.w / 2 > this.body.center.x ? 1 : -1
    this.phase = 'aim'
    this.timer = AIM_TIME
    this.body.velocity.x = 0
    this.sprite.setTint(0xffd9b8) // 預告：要丟了
  }

  /** 從嘴邊發射。 */
  protected muzzle() {
    return { x: this.body.center.x + this.dir * 14, y: this.body.center.y - 2 }
  }
}

/** 火苗雞：噴出直線小火球；吸收得到火焰帽。 */
class FireChick extends Shooter {
  protected shoot() {
    new EnemyProjectile(this.ctx, {
      ...this.muzzle(),
      vx: this.dir * 95,
      vy: 0,
      gravity: 0,
      radius: 5,
      color: 0xff7a2e,
      stroke: 0xb8431b,
      life: 2.5,
    })
  }
}

const FIRE_CHICK: EnemyDef = {
  texture: ENEMY_TEX.fireChick,
  w: 22,
  h: 22,
  hp: 2,
  speed: 30,
  grabbable: true,
  abilityId: 'fire',
  drop: 'fish',
}

/** 雪球精靈：往玩家丟出拋物線雪球；吸收得到冰晶帽。 */
class SnowSprite extends Shooter {
  protected shoot() {
    new EnemyProjectile(this.ctx, {
      ...this.muzzle(),
      vx: this.dir * 85,
      vy: -150,
      gravity: 420,
      radius: 5,
      color: 0xf4fbff,
      stroke: 0x6fb3d9,
      life: 3,
    })
  }
}

const SNOW_SPRITE: EnemyDef = {
  texture: ENEMY_TEX.snowSprite,
  w: 22,
  h: 22,
  hp: 2,
  speed: 26,
  grabbable: true,
  abilityId: 'ice',
  drop: 'star',
}

/** 依種類生成敵人。x = 中心、feetY = 腳底（跳跳魚是水中潛伏點）。 */
export function createEnemy(kind: W1Kind, ctx: EnemyContext, x: number, feetY: number): Enemy {
  const patrol: [number, number] = [x - PATROL_RANGE, x + PATROL_RANGE]
  switch (kind) {
    case 'seal':
      return new SealBaby(ctx, x, feetY, SEAL, patrol)
    case 'jumpFish':
      return new JumpFish(ctx, x, feetY, patrol)
    case 'fireChick':
      return new FireChick(ctx, x, feetY, FIRE_CHICK, patrol)
    case 'snowSprite':
      return new SnowSprite(ctx, x, feetY, SNOW_SPRITE, patrol)
  }
}
