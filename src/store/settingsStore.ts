import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { Command } from '../game/systems/commandState'
import { DEFAULT_KEYS, rebind, sanitizeKeys } from '../game/systems/keyBindings'
import type { KeyMap } from '../game/systems/keyBindings'

interface SettingsState {
  /** 音效音量 0–1 */
  volume: number
  /** 音樂音量 0–1 */
  musicVolume: number
  screenShake: boolean
  /** 減少閃爍：受傷無敵期間不再閃爍 */
  reduceFlash: boolean
  /** 教學提示：第一次遇到某機制時顯示操作提示 */
  tutorialHints: boolean
  keys: KeyMap
  /** 低特效模式：粒子減半，不畫雪花、煙塵、拖尾、殘影 */
  lowFx: boolean
  /** 觸控按鈕：不透明度、大小倍率、離畫面邊緣的距離（px） */
  touchOpacity: number
  touchScale: number
  touchInset: number
  setLowFx(on: boolean): void
  setTouch(patch: Partial<Record<keyof typeof TOUCH_RANGE, number>>): void
  setVolume(v: number): void
  setMusicVolume(v: number): void
  setScreenShake(on: boolean): void
  setReduceFlash(on: boolean): void
  setTutorialHints(on: boolean): void
  /** 改按鍵；這個鍵被占用時不改，回傳衝突的指令（或 'reserved'） */
  rebindKey(command: Command, key: string): Command | 'reserved' | null
  resetKeys(): void
}

export const TOUCH_RANGE = {
  touchOpacity: [0.2, 1],
  touchScale: [0.7, 1.5],
  touchInset: [0, 80],
} as const

const clamp = (v: unknown, [min, max]: readonly [number, number], fallback: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback

/** 設定（localStorage 持久化）。 */
export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      volume: 0.05,
      musicVolume: 0.05,
      screenShake: true,
      reduceFlash: false,
      tutorialHints: true,
      keys: structuredClone(DEFAULT_KEYS),
      lowFx: false,
      touchOpacity: 0.6,
      touchScale: 1,
      touchInset: 24,
      setLowFx: (lowFx) => set({ lowFx }),
      setTouch: (patch) => set(patch),
      setVolume: (volume) => set({ volume }),
      setMusicVolume: (musicVolume) => set({ musicVolume }),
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
      version: 2,
      // v1 的預設音量是音效 80%、音樂 10%：還停在舊預設的換成新預設，自己調過的不動
      migrate: (persisted) => {
        const p = { ...(persisted as Partial<SettingsState>) }
        if (p.volume === 0.8) delete p.volume
        if (p.musicVolume === 0.1) delete p.musicVolume
        return p as SettingsState
      },
      partialize: (s) => ({
        volume: s.volume,
        musicVolume: s.musicVolume,
        screenShake: s.screenShake,
        reduceFlash: s.reduceFlash,
        tutorialHints: s.tutorialHints,
        keys: s.keys,
        lowFx: s.lowFx,
        touchOpacity: s.touchOpacity,
        touchScale: s.touchScale,
        touchInset: s.touchInset,
      }),
      // 壞掉或缺欄位的設定退回預設值
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<SettingsState>
        return {
          ...current,
          volume: clamp(p.volume, [0, 1], current.volume),
          musicVolume: clamp(p.musicVolume, [0, 1], current.musicVolume),
          lowFx: typeof p.lowFx === 'boolean' ? p.lowFx : current.lowFx,
          touchOpacity: clamp(p.touchOpacity, TOUCH_RANGE.touchOpacity, current.touchOpacity),
          touchScale: clamp(p.touchScale, TOUCH_RANGE.touchScale, current.touchScale),
          touchInset: clamp(p.touchInset, TOUCH_RANGE.touchInset, current.touchInset),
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
