import { describe, expect, it } from 'vitest'
import { CORE_MAX_HP, coreOpen, moveShip, nextCoreAttack, SHIP_BOUNDS, SHIP_SPEED } from './shooter'

describe('流星射擊戰', () => {
  it('斜飛不會比直飛快，出不了範圍', () => {
    const a = moveShip({ x: 100, y: 100 }, 1, 1, 0.1)
    expect(Math.hypot(a.x - 100, a.y - 100)).toBeCloseTo(SHIP_SPEED * 0.1)
    expect(moveShip({ x: 100, y: 100 }, -1, -1, 10)).toEqual({
      x: SHIP_BOUNDS.minX,
      y: SHIP_BOUNDS.minY,
    })
    expect(moveShip({ x: 100, y: 100 }, 0, 0, 1)).toEqual({ x: 100, y: 100 })
  })

  it('水晶先合上、後打開；剩一半血合上的時間變短', () => {
    expect(coreOpen(0, CORE_MAX_HP)).toBe(false)
    expect(coreOpen(3.2, CORE_MAX_HP)).toBe(false)
    expect(coreOpen(3.6, CORE_MAX_HP)).toBe(true)
    expect(coreOpen(3.2, CORE_MAX_HP / 2)).toBe(true)
    expect(coreOpen(6.6, CORE_MAX_HP)).toBe(false) // 下一輪
  })

  it('招式照順序輪流', () => {
    const a = nextCoreAttack(null)
    const b = nextCoreAttack(a)
    const c = nextCoreAttack(b)
    const d = nextCoreAttack(c)
    const e = nextCoreAttack(d)
    expect(new Set([a, b, c, d, e]).size).toBe(5)
    expect(nextCoreAttack(e)).toBe(a)
  })
})
