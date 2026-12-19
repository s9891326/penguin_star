import { describe, expect, it } from 'vitest'
import { currentVector, TIDE, tideLevel, tideSurface } from './ocean'

describe('潮汐', () => {
  it('高潮停留 → 退潮 → 低潮停留 → 漲潮，週期循環', () => {
    expect(tideLevel(0)).toBe(1)
    expect(tideLevel(TIDE.high - 0.01)).toBe(1)
    const mid = tideLevel(TIDE.high + TIDE.fall / 2)
    expect(mid).toBeGreaterThan(0.4)
    expect(mid).toBeLessThan(0.6)
    expect(tideLevel(TIDE.high + TIDE.fall + 0.1)).toBe(0)
    const cycle = TIDE.high + TIDE.fall + TIDE.low + TIDE.rise
    expect(tideLevel(cycle - 0.01)).toBeGreaterThan(0.99)
    expect(tideLevel(cycle + 0.5)).toBe(1)
  })

  it('offset 讓潮汐區錯開，負數也能算', () => {
    expect(tideLevel(0, TIDE.high + TIDE.fall + 0.1)).toBe(0)
    // offset -1 = 週期結束前 1 秒 = 漲潮的後半段；-0.5 更接近高潮
    expect(tideLevel(0, -1)).toBeCloseTo(0.5, 5)
    expect(tideLevel(0, -0.5)).toBeGreaterThan(tideLevel(0, -1))
    expect(tideLevel(0, -0.5)).toBeLessThan(1)
  })

  it('潮位 1 水面在高處、0 水面往下降 drop，水體高度跟著變', () => {
    expect(tideSurface(100, 48, 200, 1)).toEqual({ y: 100, h: 100 })
    expect(tideSurface(100, 48, 200, 0)).toEqual({ y: 148, h: 52 })
    expect(tideSurface(100, 48, 200, 0.5).y).toBe(124)
  })
})

describe('水流', () => {
  it('四個方向的單位向量（y 往下為正）', () => {
    expect(currentVector('left')).toEqual({ dx: -1, dy: 0 })
    expect(currentVector('right')).toEqual({ dx: 1, dy: 0 })
    expect(currentVector('up')).toEqual({ dx: 0, dy: -1 })
    expect(currentVector('down')).toEqual({ dx: 0, dy: 1 })
  })
})
