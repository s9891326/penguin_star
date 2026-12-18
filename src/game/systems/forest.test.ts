import { describe, expect, it } from 'vitest'
import { GUST, gustState, LIGHT, playerLight, vineAt } from './forest'

describe('陣風', () => {
  it('吹 → 預告 → 停，週期循環', () => {
    expect(gustState(0)).toBe('blow')
    expect(gustState(GUST.on - 0.01)).toBe('blow')
    expect(gustState(GUST.on + 0.1)).toBe('calm')
    expect(gustState(GUST.on + GUST.off - 0.1)).toBe('warn')
    expect(gustState(GUST.on + GUST.off + 0.1)).toBe('blow')
  })

  it('offset 讓風區錯開，負數也能算', () => {
    expect(gustState(0, GUST.on + 0.1)).toBe('calm')
    expect(gustState(0, -0.5)).toBe('warn')
  })
})

describe('藤蔓', () => {
  const vine = { x: 100, y: 50, w: 16, h: 80 }
  it('中心在藤蔓內（左右允許 2px）才抓得到', () => {
    expect(vineAt([vine], 108, 90)).toBe(vine)
    expect(vineAt([vine], 99, 90)).toBe(vine)
    expect(vineAt([vine], 90, 90)).toBeNull()
    expect(vineAt([vine], 108, 49)).toBeNull()
    expect(vineAt([vine], 108, 131)).toBeNull()
  })
})

describe('燈光', () => {
  it('火焰帽的光圈比較大', () => {
    expect(playerLight(null)).toBe(LIGHT.player)
    expect(playerLight('ice')).toBe(LIGHT.player)
    expect(playerLight('fire')).toBe(LIGHT.fire)
    expect(LIGHT.fire).toBeGreaterThan(LIGHT.player)
  })
})
