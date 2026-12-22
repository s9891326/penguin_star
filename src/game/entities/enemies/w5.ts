import { ENEMY_TEX } from '../../art/enemyArt'
import { Enemy } from './Enemy'
import type { EnemyContext, EnemyDef } from './Enemy'
import { isGround } from './enemyLogic'
import { PATROL_RANGE } from './w1'

/** W5 新敵人：發條海鷗、齒輪兵。 */
export type W5Kind = 'clockGull' | 'gearSoldier'

const GULL_HALF = 72
const GULL_SPEED = 48
const GULL_BOB = 16

/** 發條海鷗：在空中左右來回飛，一邊上下起伏（像上緊發條的玩具）。套得住，但沒有能力。 */
class ClockGull extends Enemy {
  private t = Math.random() * Math.PI * 2
  private readonly homeX: number
  private readonly homeY: number

  constructor(ctx: EnemyContext, x: number, feetY: number, def: EnemyDef) {
    super(ctx, x, feetY, def, [x - GULL_HALF, x + GULL_HALF])
    this.homeX = x
    this.homeY = this.sprite.y
    this.body.setAllowGravity(false)
  }

  protected behave(dt: number) {
    this.t += dt
    const b = this.body
    if (b.blocked.left) this.dir = 1
    else if (b.blocked.right) this.dir = -1
    else if (
      Math.abs(b.center.x - this.homeX) >= GULL_HALF &&
      Math.sign(b.center.x - this.homeX) === this.dir
    )
      this.dir = this.dir > 0 ? -1 : 1
    b.velocity.x = this.dir * GULL_SPEED
    b.velocity.y = (this.homeY + Math.sin(this.t * 2.4) * GULL_BOB - this.sprite.y) * 5
  }
}

const GULL: EnemyDef = {
  texture: ENEMY_TEX.clockGull,
  w: 26,
  h: 18,
  hp: 2,
  speed: GULL_SPEED,
  grabbable: true,
  drop: 'star',
}

const SOLDIER_SIGHT = 110
const SOLDIER_WINDUP = 0.35
const SOLDIER_CHARGE_SPEED = 130
const SOLDIER_CHARGE_MAX = 0.8
const SOLDIER_COOLDOWN = 1.4
const SOLDIER_TINT = 0xffd9b8

type SoldierState = 'patrol' | 'windup' | 'charge'

/** 齒輪兵：身體是轉動的齒輪，平常慢慢巡邏；玩家出現在前方同一層就蓄力一下、猛衝過來。套不起來，但套索抽得到。 */
class GearSoldier extends Enemy {
  private state: SoldierState = 'patrol'
  private timer = 0
  private cooldown = 0

  protected behave(dt: number) {
    const b = this.body
    this.cooldown = Math.max(0, this.cooldown - dt)
    switch (this.state) {
      case 'patrol': {
        this.patrolWalk()
        const p = this.ctx.nearestPlayer(this.body.center)
        if (!p || this.cooldown > 0) break
        const dx = p.x + p.w / 2 - b.center.x
        const sameFloor = Math.abs(p.y + p.h - b.bottom) < 24
        if (sameFloor && Math.abs(dx) < SOLDIER_SIGHT && Math.sign(dx) === this.dir) {
          this.state = 'windup'
          this.timer = SOLDIER_WINDUP
          this.sprite.setTint(SOLDIER_TINT)
        }
        break
      }
      case 'windup':
        b.velocity.x = 0
        this.timer -= dt
        if (this.timer <= 0) {
          this.sprite.clearTint()
          this.state = 'charge'
          this.timer = SOLDIER_CHARGE_MAX
        }
        break
      case 'charge': {
        this.timer -= dt
        b.velocity.x = this.dir * SOLDIER_CHARGE_SPEED
        const ahead = b.center.x + this.dir * (b.halfWidth + 3)
        const wall = this.dir > 0 ? b.blocked.right : b.blocked.left
        if (
          this.timer <= 0 ||
          wall ||
          (b.blocked.down && !isGround(this.ctx.geo, ahead, b.bottom + 3))
        ) {
          this.state = 'patrol'
          this.cooldown = SOLDIER_COOLDOWN
        }
        break
      }
    }
  }
}

const SOLDIER: EnemyDef = {
  texture: ENEMY_TEX.gearSoldier,
  w: 22,
  h: 26,
  hp: 3,
  speed: 20,
  grabbable: false,
  drop: 'fish',
}

export function createW5Enemy(kind: W5Kind, ctx: EnemyContext, x: number, feetY: number): Enemy {
  switch (kind) {
    case 'clockGull':
      return new ClockGull(ctx, x, feetY, GULL)
    case 'gearSoldier':
      return new GearSoldier(ctx, x, feetY, SOLDIER, [x - PATROL_RANGE, x + PATROL_RANGE])
  }
}
