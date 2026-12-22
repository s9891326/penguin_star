import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { CharacterId } from './progressLogic'

/** 每張排行榜保留幾名 */
export const BOARD_SIZE = 5

export interface TrialEntry {
  /** 秒 */
  time: number
  /** 達成時間（epoch ms） */
  at: number
}

type Boards = Record<string, TrialEntry[]>

/** 每關、每個角色各一張排行榜 */
export const boardKey = (levelId: string, character: CharacterId) => `${levelId}:${character}`

/** 照時間插入，同時間的先到先贏；rank 從 1 起，null = 沒進榜。 */
export function insertEntry(
  board: TrialEntry[],
  entry: TrialEntry,
): { board: TrialEntry[]; rank: number | null } {
  const index = board.filter((e) => e.time <= entry.time).length
  if (index >= BOARD_SIZE) return { board, rank: null }
  return { board: board.toSpliced(index, 0, entry).slice(0, BOARD_SIZE), rank: index + 1 }
}

/** 讀檔：丟掉壞資料，重新排序。 */
export function sanitizeBoards(raw: unknown): Boards {
  const boards: Boards = {}
  if (!raw || typeof raw !== 'object') return boards
  for (const [key, list] of Object.entries(raw)) {
    if (!Array.isArray(list)) continue
    boards[key] = list
      .filter((e): e is TrialEntry => Number.isFinite(e?.time) && Number.isFinite(e?.at))
      .sort((a, b) => a.time - b.time)
      .slice(0, BOARD_SIZE)
  }
  return boards
}

interface LeaderboardState {
  boards: Boards
  /** 記一筆成績，回傳名次（null = 沒進榜） */
  add(levelId: string, character: CharacterId, time: number): number | null
}

/** 計時挑戰排行榜：整台裝置共用，和存檔欄位分開存。 */
export const useLeaderboardStore = create<LeaderboardState>()(
  persist(
    (set, get) => ({
      boards: {},
      add: (levelId, character, time) => {
        const key = boardKey(levelId, character)
        const { boards } = get()
        const { board, rank } = insertEntry(boards[key] ?? [], { time, at: Date.now() })
        if (rank !== null) set({ boards: { ...boards, [key]: board } })
        return rank
      },
    }),
    {
      name: 'penguin-star-leaderboard',
      storage: createJSONStorage(() => localStorage),
      version: 1,
      partialize: (s) => ({ boards: s.boards }),
      merge: (persisted, current) => ({
        ...current,
        boards: sanitizeBoards((persisted as { boards?: unknown } | undefined)?.boards),
      }),
    },
  ),
)
