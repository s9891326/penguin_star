import { describe, expect, it } from 'vitest'
import {
  BEAR_ORDER,
  BEAR_PHASES,
  bossPhase,
  CUCKOO_ORDER,
  CUCKOO_PHASES,
  dartAngles,
  ANGLER_ORDER,
  ANGLER_PHASES,
  icicleXs,
  nextAnglerAttack,
  nextCuckooAttack,
  nextAttack,
  nextOwlAttack,
  nextSnakeAttack,
  OWL_ORDER,
  OWL_PHASES,
  SNAKE_ORDER,
  SNAKE_PHASES,
  mirrored,
  nextShadowAttack,
  SHADOW_PHASES,
} from './bossLogic'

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

describe('響尾蛇鏢客', () => {
  it('招式從射飛鏢開始，依序輪流', () => {
    expect(nextSnakeAttack(null)).toBe('dart')
    const seq: string[] = []
    let a = nextSnakeAttack(null)
    for (let i = 0; i < 6; i++) {
      seq.push(a)
      a = nextSnakeAttack(a)
    }
    expect(seq).toEqual(['dart', 'dash', 'spikes', 'dart', 'dash', 'spikes'])
    expect(new Set(SNAKE_ORDER).size).toBe(3)
  })

  it('第二階段更快、飛鏢更多、衝撞更快、尖刺更密、多丟一顆滾草球', () => {
    expect(SNAKE_PHASES[2].rest).toBeLessThan(SNAKE_PHASES[1].rest)
    expect(SNAKE_PHASES[2].darts).toBeGreaterThan(SNAKE_PHASES[1].darts)
    expect(SNAKE_PHASES[2].dashSpeed).toBeGreaterThan(SNAKE_PHASES[1].dashSpeed)
    expect(SNAKE_PHASES[2].spikes).toBeGreaterThan(SNAKE_PHASES[1].spikes)
    expect(SNAKE_PHASES[2].tumbleweeds).toBeGreaterThan(SNAKE_PHASES[1].tumbleweeds)
  })

  it('貓頭鷹魔術師：招式從魔術牌開始輪流，第二階段全面加強', () => {
    expect(nextOwlAttack(null)).toBe('cards')
    const seq: string[] = []
    let a = nextOwlAttack(null)
    for (let i = 0; i < 6; i++) {
      seq.push(a)
      a = nextOwlAttack(a)
    }
    expect(seq).toEqual(['cards', 'vanish', 'feathers', 'cards', 'vanish', 'feathers'])
    expect(new Set(OWL_ORDER).size).toBe(3)
    expect(OWL_PHASES[2].rest).toBeLessThan(OWL_PHASES[1].rest)
    expect(OWL_PHASES[2].cards).toBeGreaterThan(OWL_PHASES[1].cards)
    expect(OWL_PHASES[2].diveSpeed).toBeGreaterThan(OWL_PHASES[1].diveSpeed)
    expect(OWL_PHASES[2].feathers).toBeGreaterThan(OWL_PHASES[1].feathers)
    expect(OWL_PHASES[2].orbs).toBeGreaterThan(OWL_PHASES[1].orbs)
  })

  it('鮟鱇燈籠王：招式從光球開始輪流，第二階段全面加強', () => {
    expect(nextAnglerAttack(null)).toBe('lights')
    const seq: string[] = []
    let a = nextAnglerAttack(null)
    for (let i = 0; i < 6; i++) {
      seq.push(a)
      a = nextAnglerAttack(a)
    }
    expect(seq).toEqual(['lights', 'lunge', 'geysers', 'lights', 'lunge', 'geysers'])
    expect(new Set(ANGLER_ORDER).size).toBe(3)
    expect(ANGLER_PHASES[2].rest).toBeLessThan(ANGLER_PHASES[1].rest)
    expect(ANGLER_PHASES[2].lights).toBeGreaterThan(ANGLER_PHASES[1].lights)
    expect(ANGLER_PHASES[2].lungeSpeed).toBeGreaterThan(ANGLER_PHASES[1].lungeSpeed)
    expect(ANGLER_PHASES[2].geysers).toBeGreaterThan(ANGLER_PHASES[1].geysers)
    expect(ANGLER_PHASES[2].orbs).toBeGreaterThan(ANGLER_PHASES[1].orbs)
  })

  it('機械布穀鳥：第一招是報時（會變出可套的齒輪球），三招循環，第二階段更強', () => {
    expect(nextCuckooAttack(null)).toBe('chime')
    const seq: string[] = []
    let a = nextCuckooAttack(null)
    for (let i = 0; i < 6; i++) {
      seq.push(a)
      a = nextCuckooAttack(a)
    }
    expect(seq).toEqual(['chime', 'swoop', 'gears', 'chime', 'swoop', 'gears'])
    expect(new Set(CUCKOO_ORDER).size).toBe(3)
    expect(CUCKOO_PHASES[2].rest).toBeLessThan(CUCKOO_PHASES[1].rest)
    expect(CUCKOO_PHASES[2].notes).toBeGreaterThan(CUCKOO_PHASES[1].notes)
    expect(CUCKOO_PHASES[2].swoopSpeed).toBeGreaterThan(CUCKOO_PHASES[1].swoopSpeed)
    expect(CUCKOO_PHASES[2].gears).toBeGreaterThan(CUCKOO_PHASES[1].gears)
    expect(CUCKOO_PHASES[2].orbs).toBeGreaterThan(CUCKOO_PHASES[1].orbs)
  })

  it('暗影藍企鵝：先吐黑星、再用套索，輪流出招；第二階段延遲更短並有分身', () => {
    expect(nextShadowAttack(null)).toBe('stars')
    expect(nextShadowAttack('stars')).toBe('lasso')
    expect(nextShadowAttack('lasso')).toBe('stars')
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
