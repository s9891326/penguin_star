import { describe, expect, it } from 'vitest'
import { BOARD_SIZE, insertEntry, sanitizeBoards } from './leaderboardStore'

const board = (...times: number[]) => times.map((time) => ({ time, at: 0 }))
const times = (b: { time: number }[]) => b.map((e) => e.time)

describe('計時挑戰排行榜', () => {
  it('照時間插入並回報名次', () => {
    const first = insertEntry([], { time: 50, at: 1 })
    expect(first).toEqual({ board: [{ time: 50, at: 1 }], rank: 1 })
    const r = insertEntry(board(40, 60), { time: 50, at: 1 })
    expect([times(r.board), r.rank]).toEqual([[40, 50, 60], 2])
  })

  it('同時間排在先前的成績後面', () => {
    expect(insertEntry(board(40, 50), { time: 40, at: 1 }).rank).toBe(2)
  })

  it('只留前 5 名：擠掉最後一名，太慢就不進榜', () => {
    const full = board(10, 20, 30, 40, 50)
    const r = insertEntry(full, { time: 45, at: 1 })
    expect([times(r.board), r.rank]).toEqual([[10, 20, 30, 40, 45], 5])
    expect(insertEntry(full, { time: 51, at: 1 })).toEqual({ board: full, rank: null })
  })

  it('讀檔：丟掉壞資料、重新排序、截到 5 名', () => {
    expect(sanitizeBoards(null)).toEqual({})
    const raw = { a: [{ time: 9, at: 1 }, null, { time: 'x', at: 1 }, { time: 3, at: 1 }], b: 7 }
    expect(sanitizeBoards(raw)).toEqual({
      a: [
        { time: 3, at: 1 },
        { time: 9, at: 1 },
      ],
    })
    expect(sanitizeBoards({ a: board(6, 5, 4, 3, 2, 1) }).a).toHaveLength(BOARD_SIZE)
  })
})
