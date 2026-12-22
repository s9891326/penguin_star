import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  applyClear,
  darkSideOpen,
  hasShard,
  isCleared,
  latestSlotIndex,
  migrateProgress,
  newSlot,
  sanitizeSlots,
  SLOT_COUNT,
  totalShards,
} from './progressLogic'

describe('progressLogic：通關紀錄', () => {
  it('雙人合作（time = null）：進度照存，不動最佳時間', () => {
    const none = { stars: 3, shards: [2], time: null }
    let slot = applyClear(newSlot(t0), 'w1-1', none, 'blue', t0)
    expect(slot.levels['w1-1']).toEqual({ shards: [2], bestStars: 3, bestTime: {} })
    slot = applyClear(slot, 'w1-1', { ...none, time: 80 }, 'blue', t0)
    slot = applyClear(slot, 'w1-1', none, 'blue', t0)
    expect(slot.levels['w1-1'].bestTime).toEqual({ blue: 80 })
  })

  const t0 = 1000

  it('新存檔：沒有通關、只解鎖藍企鵝', () => {
    const slot = newSlot(t0)
    expect(isCleared(slot, 'w1-1')).toBe(false)
    expect(slot.unlockedCharacters).toEqual(['blue'])
    expect(totalShards(slot)).toBe(0)
  })

  it('通關：記下碎片、星星、時間；不修改原本的存檔', () => {
    const slot = newSlot(t0)
    const next = applyClear(slot, 'w1-1', { stars: 12, shards: [3, 1], time: 80 }, 'blue', t0 + 1)
    expect(isCleared(next, 'w1-1')).toBe(true)
    expect(next.levels['w1-1']).toEqual({ shards: [1, 3], bestStars: 12, bestTime: { blue: 80 } })
    expect(next.updatedAt).toBe(t0 + 1)
    expect(isCleared(slot, 'w1-1')).toBe(false)
  })

  it('重玩：碎片累積、星星取最高、時間取最快（依角色分開）', () => {
    let slot = applyClear(newSlot(t0), 'w1-1', { stars: 12, shards: [1], time: 80 }, 'blue', t0)
    slot = applyClear(slot, 'w1-1', { stars: 5, shards: [2], time: 95 }, 'blue', t0)
    slot = applyClear(slot, 'w1-1', { stars: 20, shards: [], time: 70 }, 'black', t0)
    const rec = slot.levels['w1-1']
    expect(rec.shards).toEqual([1, 2])
    expect(rec.bestStars).toBe(20)
    expect(rec.bestTime).toEqual({ blue: 80, black: 70 })
    expect(hasShard(slot, 'w1-1', 2)).toBe(true)
    expect(hasShard(slot, 'w1-1', 3)).toBe(false)
    expect(totalShards(slot)).toBe(2)
  })

  it('隱藏世界：打倒最終 BOSS 且 54 個碎片全收才開放；W7 的碎片不算', () => {
    const none = { stars: 0, shards: [], time: 1 }
    const all = { stars: 0, shards: [1, 2, 3], time: 1 }
    let slot = applyClear(newSlot(t0), 'w6-boss', none, 'blue', t0)
    expect(darkSideOpen(slot)).toBe(false)
    for (let w = 1; w <= 6; w++)
      for (let l = 1; l <= 3; l++)
        if (w < 6 || l < 3) slot = applyClear(slot, `w${w}-${l}`, all, 'blue', t0)
    slot = applyClear(slot, 'w6-3', { ...all, shards: [1, 2] }, 'blue', t0)
    slot = applyClear(slot, 'w7-1', all, 'blue', t0)
    expect(totalShards(slot)).toBe(53)
    expect(darkSideOpen(slot)).toBe(false)
    slot = applyClear(slot, 'w6-3', { ...all, shards: [3] }, 'black', t0) // 兩隻企鵝合併計算
    expect(darkSideOpen(slot)).toBe(true)
    const levels = { ...slot.levels }
    delete levels['w6-boss']
    expect(darkSideOpen({ ...slot, levels })).toBe(false)
  })

  it('最近玩過的欄位', () => {
    const a = newSlot(100)
    const b = newSlot(300)
    expect(latestSlotIndex([null, null, null])).toBeNull()
    expect(latestSlotIndex([a, null, b])).toBe(2)
    expect(latestSlotIndex([b, a, null])).toBe(0)
  })
})

describe('progressLogic：讀檔', () => {
  it('壞資料 → 3 個空欄位', () => {
    for (const bad of [null, undefined, 42, 'x', {}, [1, 'a', null]]) {
      const slots = sanitizeSlots(bad)
      expect(slots).toHaveLength(SLOT_COUNT)
      expect(slots.every((s) => s === null)).toBe(true)
    }
  })

  it('缺欄位的舊存檔補預設值、丟掉不合法的內容', () => {
    const [slot] = sanitizeSlots([
      {
        levels: { 'w1-1': { shards: [1, 'x', 2], bestTime: { blue: 50, black: 'z' } } },
        flags: { a: true, b: 1 },
      },
    ])
    expect(slot?.levels['w1-1']).toEqual({ shards: [1, 2], bestStars: 0, bestTime: { blue: 50 } })
    expect(slot?.flags).toEqual({ a: true })
    expect(slot?.unlockedCharacters).toEqual(['blue'])
    expect(slot?.auroraShards).toEqual([])
  })

  it('migrateProgress 回傳固定格式', () => {
    expect(migrateProgress({ slots: [newSlot(1)] }).slots).toHaveLength(SLOT_COUNT)
    expect(migrateProgress(undefined).slots).toEqual([null, null, null])
  })
})

/** 假的 localStorage，讓 persist 在 node 環境也能存取。 */
function fakeStorage() {
  const data = new Map<string, string>()
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  }
}

describe('progressStore：存檔欄位與持久化', () => {
  const storage = fakeStorage()
  let store: typeof import('./progressStore').useProgressStore

  beforeEach(async () => {
    storage.data.clear()
    vi.stubGlobal('localStorage', storage)
    vi.resetModules()
    store = (await import('./progressStore')).useProgressStore
  })

  const s = () => store.getState()

  it('開新遊戲、選存檔、刪除', () => {
    s().newGame(1)
    expect(s().activeSlot).toBe(1)
    expect(s().slots[1]).not.toBeNull()
    expect(s().slots[0]).toBeNull()
    s().selectSlot(0) // 空欄位不能選
    expect(s().activeSlot).toBe(1)
    s().deleteSlot(1)
    expect(s().slots[1]).toBeNull()
    expect(s().activeSlot).toBeNull()
  })

  it('通關只寫進目前存檔；沒選存檔時略過', () => {
    s().recordClear('w1-1', { stars: 1, shards: [1], time: 9 })
    expect(s().slots.every((x) => x === null)).toBe(true)
    s().newGame(0)
    s().recordClear('w1-1', { stars: 1, shards: [1], time: 9 })
    expect(isCleared(s().slots[0], 'w1-1')).toBe(true)
    s().addAuroraShard(1)
    s().addAuroraShard(1)
    s().setFlag('prologue')
    s().unlockCharacter('black')
    expect(s().slots[0]?.auroraShards).toEqual([1])
    expect(s().slots[0]?.flags).toEqual({ prologue: true })
    expect(s().slots[0]?.unlockedCharacters).toEqual(['blue', 'black'])
  })

  it('存進 localStorage，重新載入後還在；目前選的欄位不存', async () => {
    s().newGame(2)
    s().recordClear('w1-1', { stars: 3, shards: [1, 2], time: 42 })
    const raw = JSON.parse(storage.data.get('penguin-star-progress')!)
    expect(raw.version).toBe(2)
    expect(raw.state.activeSlot).toBeUndefined()

    vi.resetModules() // 模擬關掉瀏覽器再打開
    const reopened = (await import('./progressStore')).useProgressStore.getState()
    expect(reopened.activeSlot).toBeNull()
    expect(reopened.slots[2]?.levels['w1-1'].shards).toEqual([1, 2])
    expect(reopened.slots[0]).toBeNull()
  })

  it('換角色：沒解鎖不給換，解鎖後記在存檔；v1 舊檔補上藍企鵝', async () => {
    s().newGame(0)
    s().selectCharacter('black')
    expect(s().slots[0]?.character).toBe('blue')
    s().unlockCharacter('black')
    s().selectCharacter('black')
    expect(s().slots[0]?.character).toBe('black')

    const old = { ...s().slots[0], character: undefined }
    storage.data.set(
      'penguin-star-progress',
      JSON.stringify({ state: { slots: [old] }, version: 1 }),
    )
    vi.resetModules()
    const reopened = (await import('./progressStore')).useProgressStore.getState()
    expect(reopened.slots[0]?.character).toBe('blue')
    expect(reopened.slots[0]?.unlockedCharacters).toEqual(['blue', 'black'])
  })

  it('存檔被改壞也能開起來', async () => {
    storage.data.set(
      'penguin-star-progress',
      JSON.stringify({ state: { slots: 'oops' }, version: 1 }),
    )
    vi.resetModules()
    const reopened = (await import('./progressStore')).useProgressStore.getState()
    expect(reopened.slots).toEqual([null, null, null])
  })
})
