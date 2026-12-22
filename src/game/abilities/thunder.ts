import { FX } from '../art/fxTextures'
import { shockRing, spriteFx } from '../systems/fx'
import { forTargetsIn, particle, sideOf } from './effects'
import type { Ability, AbilityHost } from './types'

const RANGE_W = 176
const RANGE_H = 128
const COLORS = [0xfff06a, 0xffffff, 0xffd02e]
const BOLTS = 9
const BOLT_TIME = 0.22

/** 從身體往四面八方的鋸齒閃電，長度就是實際範圍。 */
function bolts(host: AbilityHost) {
  const g = host.scene.add.graphics().setDepth(7)
  for (let i = 0; i < BOLTS; i++) {
    const a = (Math.PI * 2 * (i + Math.random() * 0.5)) / BOLTS
    const pts = Array.from({ length: 7 }, (_, n) => {
      const s = n / 6
      const jag = n === 0 || n === 6 ? 0 : (n % 2 ? 1 : -1) * (4 + Math.random() * 5)
      return {
        x: host.x + (Math.cos(a) * RANGE_W * 0.5 * s - Math.sin(a) * jag),
        y: host.y + (Math.sin(a) * RANGE_H * 0.5 * s + Math.cos(a) * jag),
      }
    })
    for (const [width, color] of [
      [6, 0xf2a516],
      [3.4, 0xffe94a],
      [1.4, 0xffffff],
    ]) {
      g.lineStyle(width, color)
      g.strokePoints(pts)
    }
  }
  host.scene.tweens.add({
    targets: g,
    alpha: 0,
    duration: BOLT_TIME * 1000,
    ease: 'Cubic.easeIn',
    onComplete: () => g.destroy(),
  })
}

/** 雷電帽：按一下在身體周圍放電，範圍內的敵人受傷，也能啟動電力開關。 */
export const thunder: Ability = {
  id: 'thunder',
  name: '雷電帽',
  description: '在身體周圍放出電擊，一次打到四面八方的敵人，也能啟動電力開關。',
  controls: '按 X 放電；站在電力開關旁放電可以通電',
  hatKey: 'thunder',
  color: 0xffe94a,
  anim: 'zap',
  cooldown: 0.35,
  damage: 1,

  onActivate(host) {
    const { x, y } = host
    spriteFx(host.scene, FX.glow, { x, y, size: RANGE_W, color: 0xfff6a8, grow: 1.1, life: 0.2 })
    shockRing(host.scene, x, y, RANGE_W / 2, 0xfff06a, RANGE_H / RANGE_W)
    bolts(host)
    for (let i = 0; i < 14; i++) {
      const a = (Math.PI * 2 * i) / 14
      particle(host, {
        x: host.x,
        y: host.y - 2,
        vx: Math.cos(a) * (240 + Math.random() * 60),
        vy: Math.sin(a) * (170 + Math.random() * 50),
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
