import { FX } from '../art/fxTextures'
import { shockRing, spriteFx } from '../systems/fx'
import { forTargetsIn, frontRect, particle } from './effects'
import type { Ability } from './types'

const SWING_DELAY = 0.16 // 配合動畫：舉起 → 敲下
const AREA_W = 78
const AREA_H = 64
const DAMAGE = 3

/** 工地帽：大鐵鎚重擊前方，傷害高，能敲破木樁。 */
export const hardhat: Ability = {
  id: 'hardhat',
  name: '工地帽',
  description: '用大鐵鎚往前重擊，傷害很高，可以敲碎擋路的木樁。',
  controls: '按 X 揮鎚；對著木樁揮擊',
  hatKey: 'hardhat',
  color: 0xf2b632,
  anim: 'smash',
  cooldown: 0.3,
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
    // 大弧線揮擊 + 地面衝擊波
    spriteFx(host.scene, FX.slash, {
      x: host.x + host.facing * 34,
      y: host.y - 4,
      dx: host.facing * 10,
      size: 70,
      grow: 1.15,
      flipX: host.facing < 0,
      color: 0xfff3b0,
      life: 0.2,
    })
    shockRing(host.scene, host.x + host.facing * 44, host.y + 12, 34, 0xffffff, 0.4)
    for (let i = 0; i < 10; i++) {
      particle(host, {
        key: FX.puff,
        x: host.x + host.facing * (36 + Math.random() * 20),
        y: host.y + 12,
        vx: (Math.random() - 0.4) * host.facing * 160,
        vy: -20 - Math.random() * 90,
        radius: 4 + Math.random() * 4,
        color: i % 2 ? 0xe8f2fa : 0xb8c4d0,
        life: 0.3,
      })
    }
  },
}
