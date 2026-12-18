import { describe, expect, it } from 'vitest'
import type { Geometry } from '../playerLogic'
import { isGround, patrolDir } from './enemyLogic'

const base = { cx: 100, patrol: [60, 140] as [number, number], blocked: false, groundAhead: true }

describe('patrolDir', () => {
  it('範圍內且前方沒事：維持方向', () => {
    expect(patrolDir({ ...base, dir: 1 })).toBe(1)
    expect(patrolDir({ ...base, dir: -1 })).toBe(-1)
  })

  it('碰牆或前方是懸崖：掉頭', () => {
    expect(patrolDir({ ...base, dir: 1, blocked: true })).toBe(-1)
    expect(patrolDir({ ...base, dir: -1, groundAhead: false })).toBe(1)
  })

  it('走到巡邏範圍邊界：往回走', () => {
    expect(patrolDir({ ...base, dir: -1, cx: 60 })).toBe(1)
    expect(patrolDir({ ...base, dir: 1, cx: 140 })).toBe(-1)
  })
})

describe('isGround', () => {
  const geo: Geometry = {
    solids: [{ x: 0, y: 100, w: 50, h: 16, surface: 'snow' }],
    oneWays: [{ x: 60, y: 80, w: 20, h: 8 }],
    water: [],
  }

  it('實心地形與單向平台都算地面，空處不算', () => {
    expect(isGround(geo, 10, 105)).toBe(true)
    expect(isGround(geo, 70, 82)).toBe(true)
    expect(isGround(geo, 55, 105)).toBe(false)
  })
})
