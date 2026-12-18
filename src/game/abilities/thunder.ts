import { forTargetsIn, particle, sideOf } from './effects'
import type { Ability } from './types'

const RANGE_W = 76
const RANGE_H = 56
const COLORS = [0xfff06a, 0xffffff, 0xffd02e]

/** 雷電帽：按一下在身體周圍放電，範圍內的敵人受傷，也能啟動電力開關。 */
export const thunder: Ability = {
  id: 'thunder',
  name: '雷電帽',
  description: '在身體周圍放出電擊，一次打到四面八方的敵人，也能啟動電力開關。',
  controls: '按 X 放電；站在電力開關旁放電可以通電',
  hatKey: 'thunder',
  anim: 'zap',
  cooldown: 0.5,
  damage: 1,

  onActivate(host) {
    for (let i = 0; i < 14; i++) {
      const a = (Math.PI * 2 * i) / 14
      particle(host, {
        x: host.x,
        y: host.y - 2,
        vx: Math.cos(a) * (90 + Math.random() * 30),
        vy: Math.sin(a) * (70 + Math.random() * 25),
        radius: 2 + Math.random() * 2,
        color: COLORS[i % COLORS.length],
        life: 0.28,
      })
    }
    const area = { x: host.x - RANGE_W / 2, y: host.y - RANGE_H / 2, w: RANGE_W, h: RANGE_H }
    forTargetsIn(host, area, (t) => {
      t.damage(thunder.damage, sideOf(host, t))
      t.interact?.('zap')
    })
  },
}
