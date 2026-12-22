import { describe, expect, it } from 'vitest'
import { GEAR_PAUSE, GEAR_SPEED, gateOpen, gearCycle, gearProgress, tickTimer } from './clock'

describe('齒輪平台位置', () => {
  const dist = 80
  const travel = dist / GEAR_SPEED

  it('起點停一下、走過去、終點停一下、走回來', () => {
    expect(gearProgress(0, dist)).toBe(0)
    expect(gearProgress(GEAR_PAUSE / 2, dist)).toBe(0)
    expect(gearProgress(GEAR_PAUSE + travel / 2, dist)).toBeCloseTo(0.5)
    expect(gearProgress(GEAR_PAUSE + travel + GEAR_PAUSE / 2, dist)).toBe(1)
    expect(gearProgress(2 * GEAR_PAUSE + travel + travel / 2, dist)).toBeCloseTo(0.5)
  })

  it('一圈之後回到原點，phase 會錯開', () => {
    const cycle = gearCycle(dist)
    expect(gearProgress(cycle + 0.3, dist)).toBeCloseTo(gearProgress(0.3, dist))
    expect(gearProgress(0, dist, GEAR_PAUSE + travel / 2)).toBeCloseTo(0.5)
    expect(gearProgress(0, dist, -1)).toBeGreaterThanOrEqual(0)
  })

  it('距離是 0 就不動；負的距離和正的走得一樣', () => {
    expect(gearProgress(3, 0)).toBe(0)
    expect(gearProgress(2, -dist)).toBeCloseTo(gearProgress(2, dist))
  })
})

describe('時間開關', () => {
  it('倒數不會小於 0', () => {
    expect(tickTimer(1, 0.4)).toBeCloseTo(0.6)
    expect(tickTimer(0.1, 0.4)).toBe(0)
  })

  it('還有時間就開著；時間到了，門裡有人就先不關、沒人才關', () => {
    expect(gateOpen(2, false, false)).toBe(true)
    expect(gateOpen(0, true, true)).toBe(true)
    expect(gateOpen(0, true, false)).toBe(false)
    expect(gateOpen(0, false, true)).toBe(false)
  })
})
