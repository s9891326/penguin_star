import { describe, expect, it } from 'vitest'
import { CommandState } from '../systems/commandState'
import type { RawInput } from '../systems/commandState'
import { approach, overlaps, pointInRects } from './playerLogic'
import { DEFAULT_TUNING, jumpApexHeight, TUNING_GROUPS } from './playerTuning'

describe('playerLogic', () => {
  it('approach 不會越過目標', () => {
    expect(approach(0, 10, 3)).toBe(3)
    expect(approach(9, 10, 3)).toBe(10)
    expect(approach(0, -10, 4)).toBe(-4)
    expect(approach(-9, -10, 4)).toBe(-10)
    expect(approach(5, 5, 4)).toBe(5)
  })

  it('overlaps：貼著不算重疊，穿入才算', () => {
    const a = { x: 0, y: 0, w: 10, h: 10 }
    expect(overlaps(a, { x: 10, y: 0, w: 5, h: 5 })).toBe(false)
    expect(overlaps(a, { x: 0, y: 10, w: 5, h: 5 })).toBe(false)
    expect(overlaps(a, { x: 9, y: 9, w: 5, h: 5 })).toBe(true)
  })

  it('pointInRects', () => {
    expect(pointInRects(5, 5, [{ x: 0, y: 0, w: 10, h: 10 }])).toBe(true)
    expect(pointInRects(10, 5, [{ x: 0, y: 0, w: 10, h: 10 }])).toBe(false)
  })
})

describe('CommandState', () => {
  const raw = (over: Partial<RawInput>): RawInput => ({
    left: false,
    right: false,
    up: false,
    down: false,
    jump: false,
    action: false,
    drop: false,
    pause: false,
    ...over,
  })

  it('justPressed 只在按下的那一幀為真', () => {
    const s = new CommandState()
    s.update(raw({ jump: true }))
    expect(s.justPressed('jump')).toBe(true)
    expect(s.isDown('jump')).toBe(true)
    s.update(raw({ jump: true }))
    expect(s.justPressed('jump')).toBe(false)
    expect(s.isDown('jump')).toBe(true)
    s.update(raw({}))
    expect(s.justReleased('jump')).toBe(true)
    expect(s.isDown('jump')).toBe(false)
  })

  it('兩次取樣之間快速點一下（已放開）也算按到；放開又按算新的一次', () => {
    const s = new CommandState()
    s.update(raw({}), new Set(['jump'] as const))
    expect(s.justPressed('jump')).toBe(true)
    s.update(raw({ jump: true }), new Set(['jump'] as const))
    expect(s.justPressed('jump')).toBe(true)
    s.update(raw({}))
    expect(s.justReleased('jump')).toBe(true)
  })
})

describe('手感數值', () => {
  it('單次跳躍高度在 3~5 格之間（16px/格），拍翅才能上更高', () => {
    const h = jumpApexHeight(DEFAULT_TUNING)
    expect(h).toBeGreaterThan(48)
    expect(h).toBeLessThan(80)
  })

  it('每個數值都有面板欄位，預設值落在滑桿範圍內', () => {
    const fields = TUNING_GROUPS.flatMap((g) => g.fields)
    expect(fields.map((f) => f.key).sort()).toEqual(Object.keys(DEFAULT_TUNING).sort())
    for (const f of fields) {
      expect(DEFAULT_TUNING[f.key]).toBeGreaterThanOrEqual(f.min)
      expect(DEFAULT_TUNING[f.key]).toBeLessThanOrEqual(f.max)
    }
  })

  it('最大下墜速度每幀位移小於單向平台厚度（不會穿過去）', () => {
    expect(DEFAULT_TUNING.maxFall / 60).toBeLessThan(8)
  })
})
