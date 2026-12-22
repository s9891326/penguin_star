import { particle } from './effects'
import type { Ability } from './types'

/** 按住超過這麼久放開就是蓄力彈。 */
const CHARGE_TIME = 0.6

/** 神槍手帽：按一下射出軟木塞；按住蓄力再放開，射出又快又大的蓄力彈（傷害 2）。 */
export const sharpshooter: Ability = {
  id: 'sharpshooter',
  name: '神槍手帽',
  description: '發射軟木塞子彈，打得到遠處的標靶開關。按住蓄力再放開，威力加倍。',
  controls: '按 X 射擊；按住 X 蓄力、放開射出蓄力彈',
  hatKey: 'sharpshooter',
  color: 0xd9a066,
  releaseSfx: true,
  holdAnim: 'aim',
  cooldown: 0.2,
  damage: 1,

  onHold(host, rt, dt) {
    // 蓄滿時身上冒一圈閃光
    if (rt.holdTime >= CHARGE_TIME && rt.holdTime - dt < CHARGE_TIME) {
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8
        particle(host, {
          x: host.x,
          y: host.y - 4,
          vx: Math.cos(a) * 40,
          vy: Math.sin(a) * 40,
          radius: 2.5,
          color: 0xffe9a8,
          life: 0.3,
        })
      }
    }
  },

  onRelease(host, rt, cancelled) {
    if (cancelled) return
    const big = rt.holdTime >= CHARGE_TIME
    host.launch({
      x: host.x + host.facing * 14,
      y: host.y - 3,
      vx: host.facing * (big ? 520 : 420),
      vy: 0,
      gravity: 0,
      radius: big ? 9 : 5,
      color: 0xd9a066,
      stroke: 0x6b4226,
      life: big ? 1.3 : 1,
      damage: big ? sharpshooter.damage * 2 : sharpshooter.damage,
      interact: 'cork',
    })
  },
}
