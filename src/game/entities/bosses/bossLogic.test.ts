import { describe, expect, it } from 'vitest'
import {
  ANGLER_MOVES,
  ANGLER_PHASES,
  AttackDeck,
  BARON_MOVES,
  BEAR_MOVES,
  BEAR_PHASES,
  bossPhase,
  CAPTAIN_MOVES,
  CUCKOO_MOVES,
  CUCKOO_PHASES,
  dartAngles,
  icicleXs,
  mirrored,
  OWL_MOVES,
  OWL_PHASES,
  SHADOW_MOVES,
  SHADOW_PHASES,
  SNAKE_MOVES,
  SNAKE_PHASES,
  SPIRIT_MOVES,
} from './bossLogic'

describe('bossLogic', () => {
  it('血量一半以下進第二階段', () => {
    expect(bossPhase(10, 10)).toBe(1)
    expect(bossPhase(6, 10)).toBe(1)
    expect(bossPhase(5, 10)).toBe(2)
    expect(bossPhase(1, 10)).toBe(2)
  })

  it('每三招一定有一次第一招，中間不連續重複，其餘招式全部輪得到', () => {
    const deck = new AttackDeck(BEAR_MOVES)
    const seq = Array.from({ length: 60 }, () => deck.next(1))
    const others = seq.filter((_, i) => i % 3 !== 0)
    expect(seq.every((a, i) => (a === 'throw') === (i % 3 === 0))).toBe(true)
    expect(others.every((a, i) => a !== others[i - 1])).toBe(true)
    expect(new Set(seq)).toEqual(new Set(BEAR_MOVES[1]))
  })

  it('進入第二階段後會用到新招式', () => {
    const deck = new AttackDeck(BEAR_MOVES, 2)
    for (let i = 0; i < 3; i++) expect(deck.next(1)).not.toBe('volley')
    const seq = Array.from({ length: 20 }, () => deck.next(2))
    expect(seq).toContain('volley')
  })

  it('每隻 BOSS 至少 4 招，半血後再多一招（暗影藍企鵝與小頭目 3 + 1）', () => {
    const sets = [
      BEAR_MOVES,
      SNAKE_MOVES,
      OWL_MOVES,
      ANGLER_MOVES,
      CUCKOO_MOVES,
      BARON_MOVES,
      SPIRIT_MOVES,
    ]
    for (const m of sets) expect([m[1].length, new Set<string>(m[2]).size]).toEqual([4, 5])
    for (const m of [SHADOW_MOVES, CAPTAIN_MOVES])
      expect([m[1].length, new Set<string>(m[2]).size]).toEqual([3, 4])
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

describe('響尾蛇鏢客', () => {
  it('第二階段更快、飛鏢更多、衝撞更快、尖刺更密、多丟一顆滾草球', () => {
    expect(SNAKE_PHASES[2].rest).toBeLessThan(SNAKE_PHASES[1].rest)
    expect(SNAKE_PHASES[2].darts).toBeGreaterThan(SNAKE_PHASES[1].darts)
    expect(SNAKE_PHASES[2].dashSpeed).toBeGreaterThan(SNAKE_PHASES[1].dashSpeed)
    expect(SNAKE_PHASES[2].spikes).toBeGreaterThan(SNAKE_PHASES[1].spikes)
    expect(SNAKE_PHASES[2].tumbleweeds).toBeGreaterThan(SNAKE_PHASES[1].tumbleweeds)
  })

  it('貓頭鷹魔術師：第二階段全面加強', () => {
    expect(OWL_PHASES[2].rest).toBeLessThan(OWL_PHASES[1].rest)
    expect(OWL_PHASES[2].cards).toBeGreaterThan(OWL_PHASES[1].cards)
    expect(OWL_PHASES[2].diveSpeed).toBeGreaterThan(OWL_PHASES[1].diveSpeed)
    expect(OWL_PHASES[2].feathers).toBeGreaterThan(OWL_PHASES[1].feathers)
    expect(OWL_PHASES[2].orbs).toBeGreaterThan(OWL_PHASES[1].orbs)
  })

  it('鮟鱇燈籠王：第二階段全面加強', () => {
    expect(ANGLER_PHASES[2].rest).toBeLessThan(ANGLER_PHASES[1].rest)
    expect(ANGLER_PHASES[2].lights).toBeGreaterThan(ANGLER_PHASES[1].lights)
    expect(ANGLER_PHASES[2].lungeSpeed).toBeGreaterThan(ANGLER_PHASES[1].lungeSpeed)
    expect(ANGLER_PHASES[2].geysers).toBeGreaterThan(ANGLER_PHASES[1].geysers)
    expect(ANGLER_PHASES[2].orbs).toBeGreaterThan(ANGLER_PHASES[1].orbs)
  })

  it('機械布穀鳥：第二階段更強', () => {
    expect(CUCKOO_PHASES[2].rest).toBeLessThan(CUCKOO_PHASES[1].rest)
    expect(CUCKOO_PHASES[2].notes).toBeGreaterThan(CUCKOO_PHASES[1].notes)
    expect(CUCKOO_PHASES[2].swoopSpeed).toBeGreaterThan(CUCKOO_PHASES[1].swoopSpeed)
    expect(CUCKOO_PHASES[2].gears).toBeGreaterThan(CUCKOO_PHASES[1].gears)
    expect(CUCKOO_PHASES[2].orbs).toBeGreaterThan(CUCKOO_PHASES[1].orbs)
  })

  it('暗影藍企鵝：第二階段延遲更短並有分身', () => {
    expect(SHADOW_PHASES[2].delay).toBeLessThan(SHADOW_PHASES[1].delay)
    expect(SHADOW_PHASES[2].stars).toBeGreaterThan(SHADOW_PHASES[1].stars)
    expect([SHADOW_PHASES[1].clone, SHADOW_PHASES[2].clone]).toEqual([false, true])
  })

  it('鏡像：重演 delay 秒前的位置，左右以場地中線翻面、高度不變', () => {
    const arena = { x: 0, w: 640 }
    const history = [
      { t: 0, x: 100, feetY: 320 },
      { t: 0.5, x: 200, feetY: 300 },
      { t: 1, x: 320, feetY: 280 },
    ]
    expect(mirrored(history, 1.1, 0.6, arena)).toEqual({ x: 440, feetY: 300 })
    expect(mirrored(history, 1.1, 0, arena)).toEqual({ x: 320, feetY: 280 })
    expect(mirrored(history, 0.1, 0.6, arena)).toEqual({ x: 540, feetY: 320 }) // 還沒有夠舊的紀錄
  })

  it('飛鏢扇形以瞄準角為中心、平均散開', () => {
    expect(dartAngles(1, 1, 0.5)).toEqual([1])
    const a = dartAngles(0, 5, 1)
    expect(a).toHaveLength(5)
    expect(a[0]).toBeCloseTo(-0.5)
    expect(a[2]).toBeCloseTo(0)
    expect(a[4]).toBeCloseTo(0.5)
  })
})
