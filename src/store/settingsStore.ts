import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { Command } from '../game/systems/commandState'
import { DEFAULT_KEYS, rebind, sanitizeKeys } from '../game/systems/keyBindings'
import type { KeyMap } from '../game/systems/keyBindings'

interface SettingsState {
  /** 主音量 0–1（P13 音訊系統才會真的使用） */
  volume: number
  screenShake: boolean
  /** 減少閃爍：受傷無敵期間不再閃爍 */
  reduceFlash: boolean
  /** 教學提示：第一次遇到某機制時顯示操作提示 */
  tutorialHints: boolean
  keys: KeyMap
  setVolume(v: number): void
  setScreenShake(on: boolean): void
  setReduceFlash(on: boolean): void
  setTutorialHints(on: boolean): void
  /** 改按鍵；這個鍵被占用時不改，回傳衝突的指令（或 'reserved'） */
  rebindKey(command: Command, key: string): Command | 'reserved' | null
  resetKeys(): void
}

const clamp01 = (v: unknown, fallback: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : fallback

/** 設定（localStorage 持久化）。 */
export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      volume: 0.8,
      screenShake: true,
      reduceFlash: false,
      tutorialHints: true,
      keys: structuredClone(DEFAULT_KEYS),
      setVolume: (volume) => set({ volume }),
      setScreenShake: (screenShake) => set({ screenShake }),
      setReduceFlash: (reduceFlash) => set({ reduceFlash }),
      setTutorialHints: (tutorialHints) => set({ tutorialHints }),
      rebindKey: (command, key) => {
        const { keys, conflict } = rebind(get().keys, command, key)
        if (!conflict) set({ keys })
        return conflict
      },
      resetKeys: () => set({ keys: structuredClone(DEFAULT_KEYS) }),
    }),
    {
      name: 'penguin-star-settings',
      storage: createJSONStorage(() => localStorage),
      version: 1,
      partialize: (s) => ({
        volume: s.volume,
        screenShake: s.screenShake,
        reduceFlash: s.reduceFlash,
        tutorialHints: s.tutorialHints,
        keys: s.keys,
      }),
      // 壞掉或缺欄位的設定退回預設值
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<SettingsState>
        return {
          ...current,
          volume: clamp01(p.volume, current.volume),
          screenShake: typeof p.screenShake === 'boolean' ? p.screenShake : current.screenShake,
          reduceFlash: typeof p.reduceFlash === 'boolean' ? p.reduceFlash : current.reduceFlash,
          tutorialHints:
            typeof p.tutorialHints === 'boolean' ? p.tutorialHints : current.tutorialHints,
          keys: sanitizeKeys(p.keys),
        }
      },
    },
  ),
)
