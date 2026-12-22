import { FX } from '../art/fxTextures'
import { forTargetsIn, frontRect, particle } from './effects'
import type { Ability, AbilityHost } from './types'

const FLAME_W = 104
const FLAME_H = 48
const BURN_INTERVAL = 0.2
const DASH_SPEED = 340
const DASH_TIME = 0.28
const DASH_BURN_INTERVAL = 0.1

/** 一團火由外到內：紅 → 橘 → 黃 */
const LAYERS = [
  { color: 0xf2502e, size: 1 },
  { color: 0xff9a2e, size: 0.72 },
  { color: 0xffe96b, size: 0.42 },
]

function burn(host: AbilityHost, damage: number, area = frontRect(host, FLAME_W, FLAME_H)) {
  forTargetsIn(host, area, (t) => {
    t.damage(damage, host.facing)
    t.burn?.()
  })
}

function flame(host: AbilityHost) {
  const r = Math.random
  const life = 0.26 + r() * 0.08
  const at = {
    x: host.x + host.facing * 12,
    y: host.y - 2 + (r() - 0.5) * 6,
    // 飛到射程盡頭剛好燒完；越遠張得越開
    vx: (host.facing * (FLAME_W - 24)) / life,
    vy: (r() - 0.5) * (FLAME_H / life) * 0.7,
  }
  for (const { color, size } of LAYERS)
    particle(host, { ...at, key: FX.puff, color, radius: 7 * size, grow: 2.6, spin: 90, life })
}

/** 火焰帽：地面按住 = 前方持續噴火；空中按 = 火焰衝刺（衝刺途中燒傷身旁的敵人），落地前只能衝一次，再按是邊落邊噴火。 */
export const fire: Ability = {
  id: 'fire',
  name: '火焰帽',
  description: '前方噴出火焰燒傷敵人，也能燒掉冰牆。空中按下會往前火焰衝刺。',
  controls: '按住 X 噴火；空中按 X 火焰衝刺（落地才能再衝）',
  hatKey: 'fire',
  color: 0xff8a2e,
  loopSfx: true,
  cooldown: 0.15,
  damage: 1,

  onActivate(host, rt) {
    rt.data.burn = 0
    rt.data.fx = 0
    if (!host.isOnFloor && !rt.data.airDashed) {
      rt.data.airDashed = 1 // 衝刺不受重力影響，連續衝就能一直飛
      host.dash(host.facing * DASH_SPEED, DASH_TIME)
      rt.data.dash = DASH_TIME
      rt.data.dashBurn = 0
      rt.data.dashed = 1 // 這次按住不再噴火
    }
  },

  onHold(host, rt, dt) {
    if (rt.data.dashed) return
    rt.data.fx -= dt
    if (rt.data.fx <= 0) {
      rt.data.fx = 0.04
      flame(host)
    }
    rt.data.burn -= dt
    if (rt.data.burn <= 0) {
      rt.data.burn = BURN_INTERVAL
      burn(host, fire.damage)
    }
  },

  onRelease(_host, rt) {
    rt.data.dashed = 0
  },

  update(host, rt, dt) {
    if (host.isOnFloor) rt.data.airDashed = 0
    if (!(rt.data.dash > 0)) return
    rt.data.dash -= dt
    flame(host)
    rt.data.dashBurn -= dt
    if (rt.data.dashBurn <= 0) {
      rt.data.dashBurn = DASH_BURN_INTERVAL
      burn(host, fire.damage * 2, {
        x: host.x - 34,
        y: host.y - 26,
        w: 68,
        h: 52,
      })
    }
  },
}
