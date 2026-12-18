import { forTargetsIn, frontRect, particle } from './effects'
import type { Ability, AbilityHost } from './types'

const FLAME_W = 46
const FLAME_H = 26
const BURN_INTERVAL = 0.2
const DASH_SPEED = 280
const DASH_TIME = 0.28
const DASH_BURN_INTERVAL = 0.1

const COLORS = [0xffe45c, 0xffb02e, 0xf2704a]

function burn(host: AbilityHost, damage: number, area = frontRect(host, FLAME_W, FLAME_H)) {
  forTargetsIn(host, area, (t) => {
    t.damage(damage, host.facing)
    t.burn?.()
  })
}

function flame(host: AbilityHost) {
  const r = Math.random
  particle(host, {
    x: host.x + host.facing * (10 + r() * 6),
    y: host.y - 4 + (r() - 0.5) * 8,
    vx: host.facing * (70 + r() * 50),
    vy: -10 - r() * 30,
    radius: 3 + r() * 3,
    color: COLORS[Math.floor(r() * COLORS.length)],
    life: 0.25 + r() * 0.15,
  })
}

/** 火焰帽：地面按住 = 前方持續噴火；空中按 = 火焰衝刺（衝刺途中燒傷身旁的敵人）。 */
export const fire: Ability = {
  id: 'fire',
  name: '火焰帽',
  description: '前方噴出火焰燒傷敵人，也能燒掉冰牆。空中按下會往前火焰衝刺。',
  controls: '按住 X 噴火；空中按 X 火焰衝刺',
  hatKey: 'fire',
  cooldown: 0.15,
  damage: 1,

  onActivate(host, rt) {
    rt.data.burn = 0
    rt.data.fx = 0
    if (!host.isOnFloor) {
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
    if (!(rt.data.dash > 0)) return
    rt.data.dash -= dt
    flame(host)
    rt.data.dashBurn -= dt
    if (rt.data.dashBurn <= 0) {
      rt.data.dashBurn = DASH_BURN_INTERVAL
      burn(host, fire.damage * 2, { x: host.x - 20, y: host.y - 16, w: 40, h: 32 })
    }
  },
}
