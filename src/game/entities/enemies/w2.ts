import { ENEMY_TEX } from '../../art/enemyArt'
import { Enemy } from './Enemy'
import type { EnemyContext, EnemyDef } from './Enemy'

/** W2 新敵人：禿鷹（仙人掌槍手、炸彈螃蟹在 foes.ts）。 */
export type W2Kind = 'vulture'

const PATROL_HALF = 80
const SPEED = 42
const DIVE_SPEED = 190
const RISE_SPEED = 90
const SIGHT_X = 110
const DIVE_DROP = 28
const DIVE_MAX = 0.9
const COOLDOWN = 1.6

type State = 'patrol' | 'dive' | 'rise'

/** 禿鷹：在空中左右巡邏；玩家走到下方就俯衝過去（打不到就飛回原本的高度）。套得住，但沒有能力。 */
class Vulture extends Enemy {
  private state: State = 'patrol'
  private timer = 0
  private cooldown = 0
  private t = 0
  private readonly homeX: number
  private readonly homeY: number
  private target = { x: 0, y: 0 }

  constructor(ctx: EnemyContext, x: number, feetY: number, def: EnemyDef) {
    super(ctx, x, feetY, def, [x - PATROL_HALF, x + PATROL_HALF])
    this.homeX = x
    this.homeY = this.sprite.y
    this.body.setAllowGravity(false)
  }

  protected behave(dt: number) {
    this.t += dt
    this.cooldown = Math.max(0, this.cooldown - dt)
    const b = this.body
    switch (this.state) {
      case 'patrol': {
        if (b.blocked.left) this.dir = 1
        else if (b.blocked.right) this.dir = -1
        else if (
          Math.abs(b.center.x - this.homeX) >= PATROL_HALF &&
          Math.sign(b.center.x - this.homeX) === this.dir
        )
          this.dir = this.dir > 0 ? -1 : 1
        b.velocity.x = this.dir * SPEED
        b.velocity.y = (this.homeY + Math.sin(this.t * 3) * 5 - this.sprite.y) * 4
        const p = this.ctx.nearestPlayer(this.body.center)
        if (p && this.cooldown <= 0) {
          const px = p.x + p.w / 2
          const py = p.y + p.h / 2
          if (Math.abs(px - b.center.x) < SIGHT_X && py > b.center.y + DIVE_DROP) {
            this.target = { x: px, y: py }
            this.dir = px >= b.center.x ? 1 : -1
            this.timer = DIVE_MAX
            this.state = 'dive'
          }
        }
        break
      }
      case 'dive': {
        this.timer -= dt
        const dx = this.target.x - b.center.x
        const dy = this.target.y - b.center.y
        const dist = Math.hypot(dx, dy)
        const hit = b.blocked.left || b.blocked.right || b.blocked.up || b.blocked.down
        if (dist < 6 || this.timer <= 0 || hit) {
          this.state = 'rise'
          break
        }
        b.velocity.x = (dx / dist) * DIVE_SPEED
        b.velocity.y = (dy / dist) * DIVE_SPEED
        break
      }
      case 'rise': {
        const dx = this.homeX - b.center.x
        b.velocity.x = Math.max(-SPEED * 2, Math.min(SPEED * 2, dx * 2))
        b.velocity.y = -RISE_SPEED
        if (this.sprite.y <= this.homeY) {
          this.state = 'patrol'
          this.cooldown = COOLDOWN
        }
        break
      }
    }
  }
}

const VULTURE: EnemyDef = {
  texture: ENEMY_TEX.vulture,
  w: 26,
  h: 18,
  hp: 2,
  speed: SPEED,
  grabbable: true,
  drop: 'star',
}

export function createW2Enemy(kind: W2Kind, ctx: EnemyContext, x: number, feetY: number): Enemy {
  switch (kind) {
    case 'vulture':
      return new Vulture(ctx, x, feetY, VULTURE)
  }
}
