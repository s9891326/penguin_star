import { describe, expect, it } from 'vitest'
import { ringInReach, startSwing, stepSwing, swingPosition, swingVelocity } from './swing'
import type { SwingParams } from './swing'

const P: SwingParams = {
  gravity: 900,
  pump: 3.2,
  damping: 0.15,
  maxAngle: 1.35,
  minLen: 28,
  maxLen: 80,
}

describe('ringInReach', () => {
  const hand = { x: 100, y: 200 }
  it('只抓面向方向、射程內的勾環；多個時選最近的', () => {
    const near = { x: 150, y: 160 }
    const far = { x: 170, y: 120 }
    expect(ringInReach([far, near], hand, 1, 72, 96, 12)).toBe(near)
    expect(ringInReach([near], hand, -1, 72, 96, 12)).toBeNull() // 在背後
    expect(ringInReach([{ x: 100, y: 80 }], hand, 1, 72, 96, 12)).toBeNull() // 太高
    expect(ringInReach([{ x: 240, y: 200 }], hand, 1, 72, 96, 12)).toBeNull() // 太遠
  })
})

describe('鐘擺', () => {
  it('繩長夾在範圍內；掛上去的位置就是目前位置（夾長度前）', () => {
    const s = startSwing({ x: 100, y: 100 }, { x: 130, y: 140 }, { x: 0, y: 0 }, P)
    expect(s.len).toBeCloseTo(50, 5)
    const far = startSwing({ x: 100, y: 100 }, { x: 100, y: 300 }, { x: 0, y: 0 }, P)
    expect(far.len).toBe(P.maxLen)
  })

  it('沒有輸入時從側邊放開會來回擺動，不會衰減到停住前就爆掉', () => {
    const s = startSwing({ x: 0, y: 0 }, { x: -40, y: 40 }, { x: 0, y: 0 }, P)
    let crossed = 0
    let last = Math.sign(s.angle)
    for (let i = 0; i < 600; i++) {
      stepSwing(s, 1 / 60, 0, P)
      expect(Math.abs(s.angle)).toBeLessThanOrEqual(P.maxAngle)
      if (Math.sign(s.angle) !== last) {
        crossed++
        last = Math.sign(s.angle)
      }
    }
    expect(crossed).toBeGreaterThan(2)
  })

  it('往右推擺會越擺越高；最低點鬆手時速度是水平往擺動方向', () => {
    const s = startSwing({ x: 0, y: 0 }, { x: 0, y: 50 }, { x: 0, y: 0 }, P)
    for (let i = 0; i < 120; i++) stepSwing(s, 1 / 60, i % 60 < 30 ? 1 : -1, P)
    const calm = startSwing({ x: 0, y: 0 }, { x: 0, y: 50 }, { x: 0, y: 0 }, P)
    for (let i = 0; i < 120; i++) stepSwing(calm, 1 / 60, 0, P)
    expect(Math.abs(s.omega) + Math.abs(s.angle)).toBeGreaterThan(
      Math.abs(calm.omega) + Math.abs(calm.angle),
    )

    const bottom = { anchor: { x: 0, y: 0 }, len: 50, angle: 0, omega: 3 }
    const v = swingVelocity(bottom)
    expect(v.x).toBeCloseTo(150, 5)
    expect(v.y).toBeCloseTo(0, 5)
    expect(swingPosition(bottom)).toEqual({ x: 0, y: 50 })
  })

  it('帶著水平速度掛上去，切線分量變成角速度', () => {
    const s = startSwing({ x: 0, y: 0 }, { x: 0, y: 50 }, { x: 100, y: 0 }, P)
    expect(s.omega).toBeCloseTo(2, 5)
  })
})
