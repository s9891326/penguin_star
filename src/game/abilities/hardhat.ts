import { forTargetsIn, frontRect, particle } from './effects'
import type { Ability } from './types'

const SWING_DELAY = 0.2 // 配合動畫：舉起 → 敲下
const AREA_W = 36
const AREA_H = 36
const DAMAGE = 3

/** 工地帽：大鐵鎚重擊前方，傷害高，能敲破木樁。 */
export const hardhat: Ability = {
  id: 'hardhat',
  name: '工地帽',
  description: '用大鐵鎚往前重擊，傷害很高，可以敲碎擋路的木樁。',
  controls: '按 X 揮鎚；對著木樁揮擊',
  hatKey: 'hardhat',
  anim: 'smash',
  cooldown: 0.55,
  damage: DAMAGE,

  onActivate(_host, rt) {
    rt.data.swing = SWING_DELAY
  },

  update(host, rt, dt) {
    if (!(rt.data.swing > 0)) return
    rt.data.swing -= dt
    if (rt.data.swing > 0) return
    // 揮下：前方 + 腳邊一點點
    forTargetsIn(host, frontRect(host, AREA_W, AREA_H), (t) => {
      t.damage(DAMAGE, host.facing)
      t.interact?.('smash')
    })
    for (let i = 0; i < 6; i++) {
      particle(host, {
        x: host.x + host.facing * (16 + Math.random() * 14),
        y: host.y + 12,
        vx: host.facing * (20 + Math.random() * 40),
        vy: -20 - Math.random() * 40,
        radius: 2 + Math.random() * 2,
        color: i % 2 ? 0xe8f2fa : 0xb8c4d0,
        life: 0.3,
      })
    }
  },
}
