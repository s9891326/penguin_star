import { forTargetsIn, particle, sideOf } from './effects'
import type { Ability } from './types'

const RANGE_W = 56
const RANGE_H = 46
const HIT_INTERVAL = 0.22
const RISE_SPEED = 48
/** 一次起飛最多能緩緩上升多久，落地才恢復。 */
const RISE_TIME = 1.5
const COLORS = [0xffffff, 0xcfeeea, 0x9fe0d0]

/** 旋風帽：按住旋轉，擊退身邊的敵人、吹動風扇，並在空中緩慢上升。 */
export const whirlwind: Ability = {
  id: 'whirlwind',
  name: '旋風帽',
  description: '按住原地旋轉，打到身邊的敵人，還能吹動風扇；在空中旋轉會緩緩往上升。',
  controls: '按住 X 旋轉；空中按住 X 緩慢上升（落地才能再升）',
  hatKey: 'whirlwind',
  holdAnim: 'spin',
  cooldown: 0.2,
  damage: 1,

  onActivate(_host, rt) {
    rt.data.hit = 0
    rt.data.fx = 0
  },

  onHold(host, rt, dt) {
    rt.data.fx -= dt
    if (rt.data.fx <= 0) {
      rt.data.fx = 0.05
      const a = Math.random() * Math.PI * 2
      particle(host, {
        x: host.x + Math.cos(a) * 22,
        y: host.y + Math.sin(a) * 18,
        vx: -Math.sin(a) * 60,
        vy: Math.cos(a) * 50,
        radius: 2 + Math.random() * 1.5,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        life: 0.25,
      })
    }
    rt.data.hit -= dt
    if (rt.data.hit <= 0) {
      rt.data.hit = HIT_INTERVAL
      const area = { x: host.x - RANGE_W / 2, y: host.y - RANGE_H / 2, w: RANGE_W, h: RANGE_H }
      forTargetsIn(host, area, (t) => {
        t.damage(whirlwind.damage, sideOf(host, t))
        t.interact?.('gust')
      })
    }
    if (!host.isOnFloor && (rt.data.rise ?? RISE_TIME) > 0) {
      rt.data.rise = (rt.data.rise ?? RISE_TIME) - dt
      host.limitVy(-RISE_SPEED)
    }
  },

  update(host, rt) {
    if (host.isOnFloor) rt.data.rise = RISE_TIME
  },
}
