import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import {
  applyClear,
  migrateProgress,
  newSlot,
  PROGRESS_VERSION,
  sanitizeSlots,
} from './progressLogic'
import type { CharacterId, ClearResult, SaveSlot } from './progressLogic'

interface ProgressState {
  /** 3 個存檔欄位（null = 空的） */
  slots: (SaveSlot | null)[]
  /** 目前遊玩中的欄位（不存檔：每次開遊戲都要重新選） */
  activeSlot: number | null
  /** 開新遊戲（覆蓋該欄位）並選為目前存檔 */
  newGame(slot: number): void
  selectSlot(slot: number): void
  deleteSlot(slot: number): void
  /** 通關：寫進目前存檔（沒有選存檔時，例如開發頁，什麼都不做） */
  recordClear(levelId: string, result: ClearResult, character?: CharacterId): void
  addAuroraShard(world: number): void
  setFlag(key: string, value?: boolean): void
  unlockCharacter(id: CharacterId): void
  /** 換角色（slot 沒給 = 目前存檔）；沒解鎖的不給換 */
  selectCharacter(id: CharacterId, slot?: number): void
}

/** 改目前存檔：沒選存檔就略過。 */
const withActive =
  (fn: (slot: SaveSlot) => SaveSlot) =>
  (s: ProgressState): Partial<ProgressState> => {
    const i = s.activeSlot
    const slot = i === null ? null : s.slots[i]
    if (i === null || !slot) return {}
    const slots = [...s.slots]
    slots[i] = { ...fn(slot), updatedAt: Date.now() }
    return { slots }
  }

/** 進度存檔（zustand persist → localStorage）。改結構時調高 PROGRESS_VERSION 並補 migrate。 */
export const useProgressStore = create<ProgressState>()(
  persist(
    (set) => ({
      selectCharacter: (id, index) =>
        set((s) => {
          const i = index ?? s.activeSlot
          const slot = i === null ? null : s.slots[i]
          if (i === null || !slot || !slot.unlockedCharacters.includes(id)) return {}
          const slots = [...s.slots]
          slots[i] = { ...slot, character: id }
          return { slots }
        }),
      slots: sanitizeSlots(null),
      activeSlot: null,
      newGame: (slot) =>
        set((s) => {
          const slots = [...s.slots]
          slots[slot] = newSlot(Date.now())
          return { slots, activeSlot: slot }
        }),
      selectSlot: (slot) => set((s) => (s.slots[slot] ? { activeSlot: slot } : {})),
      deleteSlot: (slot) =>
        set((s) => {
          const slots = [...s.slots]
          slots[slot] = null
          return { slots, activeSlot: s.activeSlot === slot ? null : s.activeSlot }
        }),
      recordClear: (levelId, result, character = 'blue') =>
        set(withActive((slot) => applyClear(slot, levelId, result, character, Date.now()))),
      addAuroraShard: (world) =>
        set(
          withActive((slot) => ({
            ...slot,
            auroraShards: [...new Set([...slot.auroraShards, world])].sort((a, b) => a - b),
          })),
        ),
      setFlag: (key, value = true) =>
        set(withActive((slot) => ({ ...slot, flags: { ...slot.flags, [key]: value } }))),
      unlockCharacter: (id) =>
        set(
          withActive((slot) => ({
            ...slot,
            unlockedCharacters: [...new Set([...slot.unlockedCharacters, id])],
          })),
        ),
    }),
    {
      name: 'penguin-star-progress',
      storage: createJSONStorage(() => localStorage),
      version: PROGRESS_VERSION,
      partialize: (s) => ({ slots: s.slots }),
      migrate: (persisted) => migrateProgress(persisted),
      // 即使版本相同，壞掉的存檔也不能讓遊戲開不起來
      merge: (persisted, current) => ({
        ...current,
        slots: sanitizeSlots((persisted as { slots?: unknown } | undefined)?.slots),
      }),
    },
  ),
)

/** 目前遊玩中的存檔（沒有就 null）。 */
export const selectActiveSlot = (s: ProgressState): SaveSlot | null =>
  s.activeSlot === null ? null : s.slots[s.activeSlot]
