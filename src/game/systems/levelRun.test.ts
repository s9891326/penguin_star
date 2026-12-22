import { describe, expect, it } from 'vitest'
import { formatTime, resetRun, respawnPoint, run } from './levelRun'

describe('respawnPoint', () => {
  const entry = { x: 10, y: 20 }
  it('沒有檢查點 → 進入點', () => {
    expect(respawnPoint(null, 'a', entry)).toBe(entry)
  })
  it('同一張地圖的檢查點優先', () => {
    const cp = { level: 'a', x: 100, y: 200 }
    expect(respawnPoint(cp, 'a', entry)).toBe(cp)
  })
  it('檢查點在別張地圖 → 進入點', () => {
    expect(respawnPoint({ level: 'b', x: 1, y: 2 }, 'a', entry)).toBe(entry)
  })
})

describe('resetRun', () => {
  it('清掉所有進度並記住起始關卡', () => {
    run.collected.add('x')
    run.checkpoint = { level: 'a', x: 1, y: 2 }
    run.stars = 5
    run.elapsed = 9
    run.hurt = true
    resetRun('w1')
    expect(run).toMatchObject({
      entryLevel: 'w1',
      checkpoint: null,
      stars: 0,
      elapsed: 0,
      hurt: false,
    })
    expect(run.collected.size).toBe(0)
  })
  it('BOSS 連戰從第一場開始，換回一般關卡就清掉', () => {
    resetRun('w1_boss', false, true, true)
    expect(run.rush).toBe(0)
    resetRun('w1_1')
    expect(run.rush).toBeNull()
  })
})

describe('formatTime', () => {
  it('m:ss.cc', () => {
    expect(formatTime(0)).toBe('0:00.00')
    expect(formatTime(65.43)).toBe('1:05.43')
    expect(formatTime(-3)).toBe('0:00.00')
  })
})
