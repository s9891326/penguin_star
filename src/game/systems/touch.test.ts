import { describe, expect, it } from 'vitest'
import { stickDirections, touch } from './touch'

describe('虛擬搖桿', () => {
  it('中心附近不觸發；左右比上下敏感', () => {
    expect(stickDirections(0.2, 0.2)).toEqual({ left: false, right: false, up: false, down: false })
    expect(stickDirections(0.5, 0.5)).toEqual({ left: false, right: true, up: false, down: false })
    expect(stickDirections(-1, -0.8)).toEqual({ left: true, right: false, up: true, down: false })
  })

  it('按下記一次 tap，按住不重複', () => {
    touch.reset()
    touch.set('jump', true)
    expect([...touch.taps]).toEqual(['jump'])
    touch.taps.clear()
    touch.set('jump', true)
    expect(touch.taps.size).toBe(0)
    touch.reset()
    expect(touch.held.jump).toBe(false)
  })
})
