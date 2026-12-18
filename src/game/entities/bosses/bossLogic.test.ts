import { describe, expect, it } from 'vitest'
import { BEAR_ORDER, BEAR_PHASES, bossPhase, icicleXs, nextAttack } from './bossLogic'

describe('bossLogic', () => {
  it('血量一半以下進第二階段', () => {
    expect(bossPhase(10, 10)).toBe(1)
    expect(bossPhase(6, 10)).toBe(1)
    expect(bossPhase(5, 10)).toBe(2)
    expect(bossPhase(1, 10)).toBe(2)
  })

  it('招式從丟雪球開始，依序輪流', () => {
    expect(nextAttack(null)).toBe('throw')
    const seq: string[] = []
    let a = nextAttack(null)
    for (let i = 0; i < 6; i++) {
      seq.push(a)
      a = nextAttack(a)
    }
    expect(seq).toEqual(['throw', 'roll', 'quake', 'throw', 'roll', 'quake'])
    expect(new Set(BEAR_ORDER).size).toBe(3)
  })

  it('第二階段更快、更多顆、更多冰柱', () => {
    expect(BEAR_PHASES[2].rest).toBeLessThan(BEAR_PHASES[1].rest)
    expect(BEAR_PHASES[2].ballSpeed).toBeGreaterThan(BEAR_PHASES[1].ballSpeed)
    expect(BEAR_PHASES[2].balls).toBe(2)
    expect(BEAR_PHASES[2].icicles).toBeGreaterThan(BEAR_PHASES[1].icicles)
  })

  it('冰柱各佔一段、都在範圍內、彼此有間隔', () => {
    for (const r of [0, 0.5, 0.999]) {
      const xs = icicleXs(32, 608, 5, () => r)
      expect(xs).toHaveLength(5)
      expect(xs.every((x) => x >= 32 && x <= 608)).toBe(true)
      expect(xs).toEqual([...xs].sort((a, b) => a - b))
      const slot = (608 - 32) / 5
      for (let i = 1; i < xs.length; i++) expect(xs[i] - xs[i - 1]).toBeGreaterThan(slot * 0.3)
    }
  })
})
