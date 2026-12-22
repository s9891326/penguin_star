import type { Ability } from './types'

const BLAST_RADIUS = 64
const BLAST_DAMAGE = 2

/** 炸彈帽：往前丟出拋物線炸彈，落地或碰到敵人就爆炸，炸傷範圍內的敵人、炸開裂牆。 */
export const bomb: Ability = {
  id: 'bomb',
  name: '炸彈帽',
  description: '往前丟出拋物線炸彈，落地或碰到敵人就爆炸，能一次炸傷附近的敵人，也能炸開裂牆。',
  controls: '按 X 丟炸彈；把炸彈丟到裂牆旁邊',
  hatKey: 'bomb',
  color: 0xe2574c,
  anim: 'throw',
  cooldown: 0.45,
  damage: BLAST_DAMAGE,

  onActivate(host) {
    host.launch({
      x: host.x + host.facing * 10,
      y: host.y - 8,
      vx: host.facing * 190,
      vy: -190,
      gravity: 520,
      radius: 7,
      color: 0x3a3d4d,
      stroke: 0x1a1b24,
      life: 1.4,
      damage: 0,
      blast: { radius: BLAST_RADIUS, damage: BLAST_DAMAGE },
    })
  },
}
