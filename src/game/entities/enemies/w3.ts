import { ENEMY_TEX } from '../../art/enemyArt'
import { Enemy } from './Enemy'
import type { EnemyContext, EnemyDef } from './Enemy'
import { PATROL_RANGE } from './w1'

/** W3 新敵人：刺刺毛蟲（旋風蝙蝠、海狸工頭在 foes.ts）。 */
export type W3Kind = 'spikyCaterpillar'

/** 刺刺毛蟲：全身是刺、慢慢爬；套不起來（要用星星子彈或能力打倒）。 */
class SpikyCaterpillar extends Enemy {
  protected behave() {
    this.patrolWalk()
  }
}

const CATERPILLAR: EnemyDef = {
  texture: ENEMY_TEX.spikyCaterpillar,
  w: 30,
  h: 18,
  hp: 3,
  speed: 20,
  grabbable: false,
  drop: 'star',
}

export function createW3Enemy(kind: W3Kind, ctx: EnemyContext, x: number, feetY: number): Enemy {
  switch (kind) {
    case 'spikyCaterpillar':
      return new SpikyCaterpillar(ctx, x, feetY, CATERPILLAR, [x - PATROL_RANGE, x + PATROL_RANGE])
  }
}
