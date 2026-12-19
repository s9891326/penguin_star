import { ENEMY_TEX } from '../../art/enemyArt'
import { Enemy } from './Enemy'
import type { EnemyContext, EnemyDef } from './Enemy'
import { PATROL_RANGE } from './w1'

/** W4 新敵人：刺刺海膽（電電鰻、傘傘水母在 foes.ts）。 */
export type W4Kind = 'spikyUrchin'

/** 刺刺海膽：全身是刺、貼著海底慢慢滾；套不起來（要用星星子彈或能力打倒）。 */
class SpikyUrchin extends Enemy {
  protected behave() {
    this.patrolWalk()
  }
}

const URCHIN: EnemyDef = {
  texture: ENEMY_TEX.spikyUrchin,
  w: 22,
  h: 20,
  hp: 3,
  speed: 14,
  grabbable: false,
  drop: 'fish',
}

export function createW4Enemy(kind: W4Kind, ctx: EnemyContext, x: number, feetY: number): Enemy {
  switch (kind) {
    case 'spikyUrchin':
      return new SpikyUrchin(ctx, x, feetY, URCHIN, [x - PATROL_RANGE, x + PATROL_RANGE])
  }
}
