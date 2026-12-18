import { forTargetsIn, frontRect, particle } from './effects'
import type { Ability } from './types'

const BREATH_W = 56
const BREATH_H = 30
const COLORS = [0xffffff, 0xd8f4ff, 0x9fd8f5]

/** 冰晶帽：按一下吹出冰息，範圍內的敵人被凍成冰塊（可踢、可當踏板）。 */
export const ice: Ability = {
  id: 'ice',
  name: '冰晶帽',
  description: '吹出冰息，把前方的敵人凍成冰塊。冰塊可以站上去當踏板，也能從側面踢出去撞敵人。',
  controls: '按 X 吹冰息；走 / 跑 / 滑行撞冰塊把它踢走',
  hatKey: 'ice',
  cooldown: 0.35,
  damage: 0,

  onActivate(host) {
    for (let i = 0; i < 9; i++) {
      particle(host, {
        x: host.x + host.facing * 10,
        y: host.y - 4 + (Math.random() - 0.5) * 10,
        vx: host.facing * (110 + Math.random() * 60),
        vy: (Math.random() - 0.5) * 40,
        radius: 2 + Math.random() * 2.5,
        color: COLORS[i % COLORS.length],
        life: 0.3 + Math.random() * 0.1,
      })
    }
    forTargetsIn(host, frontRect(host, BREATH_W, BREATH_H), (t) =>
      t.freeze ? t.freeze() : t.damage(1, host.facing),
    )
  },
}
