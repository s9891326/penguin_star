import { describe, expect, it } from 'vitest'
import { DamageSystem, INVULN_TIME } from './damage'

function setup() {
  const log = { hurt: [] as number[], hits: 0, alpha: 1 }
  const target = {
    hurt: (d: 1 | -1) => log.hurt.push(d),
    rig: { setAlpha: (a: number) => (log.alpha = a) },
  }
  const sys = new DamageSystem(target, () => log.hits++)
  return { log, sys }
}

describe('DamageSystem', () => {
  it('影子衝刺中打不中，也不會進入無敵閃爍', () => {
    let hits = 0
    const target = { invincible: true, hurt: () => {}, rig: { setAlpha: () => {} } }
    const sys = new DamageSystem(target, () => hits++)
    expect(sys.tryHit(1)).toBe(false)
    expect(hits).toBe(0)
    expect(sys.invulnerable).toBe(false)
    target.invincible = false
    expect(sys.tryHit(1)).toBe(true)
  })

  it('被打中：擊退一次、通知扣血、進入無敵', () => {
    const { log, sys } = setup()
    expect(sys.tryHit(1)).toBe(true)
    expect(log.hurt).toEqual([1])
    expect(log.hits).toBe(1)
    expect(sys.invulnerable).toBe(true)
  })

  it('無敵期間不會再受傷，時間到才恢復', () => {
    const { log, sys } = setup()
    sys.tryHit(-1)
    sys.update(INVULN_TIME - 0.1)
    expect(sys.tryHit(-1)).toBe(false)
    expect(log.hits).toBe(1)
    sys.update(0.2)
    expect(sys.invulnerable).toBe(false)
    expect(log.alpha).toBe(1)
    expect(sys.tryHit(-1)).toBe(true)
    expect(log.hits).toBe(2)
  })

  it('無敵期間會閃爍（透明度在 0.35 與 1 之間切換）', () => {
    const { log, sys } = setup()
    sys.tryHit(1)
    const seen = new Set<number>()
    for (let i = 0; i < 20; i++) {
      sys.update(0.05)
      seen.add(log.alpha)
    }
    expect(seen).toContain(0.35)
    expect(seen).toContain(1)
  })

  it('reset 清掉無敵並恢復不透明', () => {
    const { log, sys } = setup()
    sys.tryHit(1)
    sys.update(0.1)
    sys.reset()
    expect(sys.invulnerable).toBe(false)
    expect(log.alpha).toBe(1)
  })
})
