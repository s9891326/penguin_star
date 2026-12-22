import { describe, expect, it } from 'vitest'
import { TILE_SIZE } from '../art/tiles'
import { CHARACTERS } from './characters'
import { DEFAULT_TUNING as t, jumpApexHeight } from './playerTuning'

describe('角色資料', () => {
  // levels/routes.test.ts 用「往上最多 7 格」驗證每一關走得通，兩個角色都要做得到
  it.each(Object.values(CHARACTERS))('$name 跳 + 拍翅至少能上 7 格', (c) => {
    const flap = (t.flapVelocity * t.flapVelocity) / (2 * t.gravity)
    const height = jumpApexHeight(t) + (t.flapMax + c.flapDelta) * flap
    expect(height).toBeGreaterThanOrEqual(7 * TILE_SIZE)
  })

  it('兩隻都是 3 格血；黑企鵝比較快、拍翅比較少', () => {
    const { blue, black } = CHARACTERS
    expect(black.speedMul).toBeGreaterThan(blue.speedMul)
    expect([blue.maxHp, black.maxHp]).toEqual([3, 3])
    expect(t.flapMax + black.flapDelta).toBe(3)
  })
})
