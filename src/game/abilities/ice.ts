import { FX } from '../art/fxTextures'
import { forTargetsIn, frontRect, particle } from './effects'
import type { Ability } from './types'

const BREATH_W = 116
const BREATH_H = 52
const COLORS = [0xffffff, 0xd8f4ff, 0x9fd8f5]

/** 冰晶帽：按一下吹出冰息，範圍內的敵人被凍成冰塊（可踢、可當踏板）。 */
export const ice: Ability = {
  id: 'ice',
  name: '冰晶帽',
  description: '吹出冰息，把前方的敵人凍成冰塊。冰塊可以站上去當踏板，也能從側面踢出去撞敵人。',
  controls: '按 X 吹冰息；走 / 跑 / 滑行撞冰塊把它踢走',
  hatKey: 'ice',
  color: 0x8fdcff,
  cooldown: 0.35,
  damage: 0,

  onActivate(host) {
    for (let i = 0; i < 22; i++) {
      const life = 0.3 + Math.random() * 0.2
      const reach = (BREATH_W - 16) * (0.45 + Math.random() * 0.55)
      const flake = i % 3 === 0 // 霧氣裡夾著雪花
      particle(host, {
        key: flake ? FX.flake : FX.puff,
        x: host.x + host.facing * 12,
        y: host.y - 3 + (Math.random() - 0.5) * 8,
        vx: (host.facing * reach) / life,
        vy: ((Math.random() - 0.5) * BREATH_H * 0.8) / life,
        radius: flake ? 4 + Math.random() * 3 : 5 + Math.random() * 3,
        grow: flake ? 1 : 2.2,
        spin: 160,
        color: flake ? 0x5fc4f5 : COLORS[i % COLORS.length],
        life,
      })
    }
    forTargetsIn(host, frontRect(host, BREATH_W, BREATH_H), (t) =>
      t.freeze ? t.freeze() : t.damage(1, host.facing),
    )
  },
}
