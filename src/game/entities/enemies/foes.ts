import { ENEMY_TEX } from '../../art/enemyArt'
import { Enemy } from './Enemy'
import type { EnemyContext, EnemyDef } from './Enemy'
import { EnemyProjectile } from './EnemyProjectile'
import { PATROL_RANGE, Shooter } from './w1'

/**
 * P9 的 6 種「能力來源」敵人：吸收後各得到一種能力（GDD §4.4 / §5）。
 * 它們的世界（W2–W4）到 P10 才做，這裡先讓能力測試場與日後關卡都能放得出來。
 */
export type FoeKind =
  'electricEel' | 'cactusGunner' | 'whirlBat' | 'beaverForeman' | 'bombCrab' | 'umbrellaJelly'

/** 電電鰻：停下來向兩側放出短短的電弧；吸收得到雷電帽。 */
class ElectricEel extends Shooter {
  protected shoot() {
    const { x, y } = this.muzzle()
    for (const dir of [-1, 1] as const)
      new EnemyProjectile(this.ctx, {
        x: x + (dir - this.dir) * 7,
        y,
        vx: dir * 150,
        vy: 0,
        gravity: 0,
        radius: 4,
        color: 0xfff06a,
        stroke: 0xb8941b,
        life: 0.4,
      })
  }
}

const EEL: EnemyDef = {
  texture: ENEMY_TEX.electricEel,
  w: 26,
  h: 16,
  hp: 2,
  speed: 28,
  grabbable: true,
  abilityId: 'thunder',
  drop: 'star',
}

/** 仙人掌槍手：站著不動，瞄準後射出一顆又快又直的軟木塞；吸收得到神槍手帽。 */
class CactusGunner extends Shooter {
  protected shoot() {
    new EnemyProjectile(this.ctx, {
      ...this.muzzle(),
      vx: this.dir * 150,
      vy: 0,
      gravity: 0,
      radius: 3,
      color: 0xd9a066,
      stroke: 0x6b4226,
      life: 2,
    })
  }
}

const CACTUS: EnemyDef = {
  texture: ENEMY_TEX.cactusGunner,
  w: 20,
  h: 28,
  hp: 2,
  speed: 0,
  grabbable: true,
  abilityId: 'sharpshooter',
  drop: 'fish',
}

/** 炸彈螃蟹：往玩家拋出一顆冒煙的炸彈；吸收得到炸彈帽。 */
class BombCrab extends Shooter {
  protected shoot() {
    new EnemyProjectile(this.ctx, {
      ...this.muzzle(),
      vx: this.dir * 80,
      vy: -160,
      gravity: 420,
      radius: 5,
      color: 0x3a3d4d,
      stroke: 0xe2574c,
      life: 3,
    })
  }
}

const CRAB: EnemyDef = {
  texture: ENEMY_TEX.bombCrab,
  w: 24,
  h: 18,
  hp: 2,
  speed: 24,
  grabbable: true,
  abilityId: 'bomb',
  drop: 'star',
}

/** 海狸工頭：平常慢慢巡邏，玩家在前方不遠處就低頭衝過來；很耐打（3 滴血）；吸收得到工地帽。 */
class BeaverForeman extends Enemy {
  protected behave() {
    const p = this.ctx.nearestPlayer(this.body.center)
    const b = this.body
    const dx = p ? p.x + p.w / 2 - b.center.x : Infinity
    const sameRow = p ? Math.abs(p.y + p.h / 2 - b.center.y) < 24 : false
    if (sameRow && Math.abs(dx) < 90 && Math.sign(dx) === this.dir) this.patrolWalk(70)
    else this.patrolWalk()
  }
}

const BEAVER: EnemyDef = {
  texture: ENEMY_TEX.beaverForeman,
  w: 26,
  h: 26,
  hp: 3,
  speed: 26,
  grabbable: true,
  abilityId: 'hardhat',
  drop: 'fish',
}

/** 會飄的敵人（旋風蝙蝠 / 傘傘水母）：不受重力，一邊左右漂一邊上下起伏。 */
class Floater extends Enemy {
  private t = 0
  private readonly homeX: number
  private readonly homeY: number
  private readonly range: number
  private readonly bob: number
  private readonly bobSpeed: number

  constructor(
    ctx: EnemyContext,
    x: number,
    feetY: number,
    def: EnemyDef,
    patrol: [number, number],
    bob: { amp: number; speed: number },
  ) {
    super(ctx, x, feetY, def, patrol)
    this.homeX = x
    this.homeY = this.sprite.y
    this.range = PATROL_RANGE
    this.bob = bob.amp
    this.bobSpeed = bob.speed
    this.body.setAllowGravity(false)
  }

  protected behave(dt: number) {
    this.t += dt
    const b = this.body
    if (
      Math.abs(b.center.x - this.homeX) >= this.range &&
      Math.sign(b.center.x - this.homeX) === this.dir
    )
      this.dir = this.dir > 0 ? -1 : 1
    if (b.blocked.left) this.dir = 1
    else if (b.blocked.right) this.dir = -1
    b.velocity.x = this.dir * this.def.speed
    // 起伏：直接朝「目標高度」靠過去，被打飛後也會自己回到原本的高度附近
    const targetY = this.homeY + Math.sin(this.t * this.bobSpeed) * this.bob
    b.velocity.y = (targetY - this.sprite.y) * 4
  }
}

const BAT: EnemyDef = {
  texture: ENEMY_TEX.whirlBat,
  w: 24,
  h: 18,
  hp: 2,
  speed: 38,
  grabbable: true,
  abilityId: 'whirlwind',
  drop: 'star',
}

const JELLY: EnemyDef = {
  texture: ENEMY_TEX.umbrellaJelly,
  w: 22,
  h: 24,
  hp: 2,
  speed: 14,
  grabbable: true,
  abilityId: 'umbrella',
  drop: 'fish',
}

/** 依種類生成。x = 中心、feetY = 腳底（飄浮的敵人是「中心在腳底往上半個身高」處）。 */
export function createFoe(kind: FoeKind, ctx: EnemyContext, x: number, feetY: number): Enemy {
  const patrol: [number, number] = [x - PATROL_RANGE, x + PATROL_RANGE]
  switch (kind) {
    case 'electricEel':
      return new ElectricEel(ctx, x, feetY, EEL, patrol)
    case 'cactusGunner':
      return new CactusGunner(ctx, x, feetY, CACTUS, patrol)
    case 'whirlBat':
      return new Floater(ctx, x, feetY, BAT, patrol, { amp: 12, speed: 2.4 })
    case 'beaverForeman':
      return new BeaverForeman(ctx, x, feetY, BEAVER, patrol)
    case 'bombCrab':
      return new BombCrab(ctx, x, feetY, CRAB, patrol)
    case 'umbrellaJelly':
      return new Floater(ctx, x, feetY, JELLY, patrol, { amp: 20, speed: 1.3 })
  }
}

export const FOE_KINDS: Record<FoeKind, true> = {
  electricEel: true,
  cactusGunner: true,
  whirlBat: true,
  beaverForeman: true,
  bombCrab: true,
  umbrellaJelly: true,
}
