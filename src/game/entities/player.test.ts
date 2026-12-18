import { describe, expect, it } from 'vitest'
import { CommandState } from '../systems/commandState'
import type { RawInput } from '../systems/commandState'
import { buildTestLevel } from '../levels/testLevel'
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

describe('測試關卡', () => {
  const level = buildTestLevel()
  const { solids, oneWays, water } = level.geometry

  it('圖層尺寸一致', () => {
    expect(level.terrain).toHaveLength(level.height / 16)
    expect(level.terrain[0]).toHaveLength(level.width / 16)
    expect(level.water).toHaveLength(level.terrain.length)
  })

  it('碰撞矩形都在關卡範圍內（深淵可以直通底部）', () => {
    for (const r of [...solids, ...oneWays, ...water]) {
      expect(r.x).toBeGreaterThanOrEqual(0)
      expect(r.y).toBeGreaterThanOrEqual(0)
      expect(r.x + r.w).toBeLessThanOrEqual(level.width)
      expect(r.y + r.h).toBeLessThanOrEqual(level.height)
    }
  })

  it('起點腳下有地面、身上沒有東西', () => {
    const { x, y } = level.start
    const body = { x: x - 9, y: y - 30, w: 18, h: 30 }
    expect(solids.some((s) => overlaps(body, s))).toBe(false)
    expect(solids.some((s) => overlaps({ x: x - 1, y, w: 2, h: 2 }, s))).toBe(true)
  })

  it('包含冰面、水、單向平台與斜坡階梯', () => {
    expect(solids.some((s) => s.surface === 'ice')).toBe(true)
    expect(water.length).toBeGreaterThan(0)
    expect(oneWays.length).toBeGreaterThan(0)
    expect(solids.some((s) => s.w === 4 && s.h <= 16)).toBe(true)
  })

  it('深淵底下沒有地面', () => {
    expect(solids.some((s) => overlaps({ x: 65 * 16, y: 24 * 16, w: 4, h: 100 }, s))).toBe(false)
  })
})
