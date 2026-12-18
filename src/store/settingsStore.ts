import { create } from 'zustand'

interface SettingsState {
  /** 主音量 0–1（P13 音訊系統才會真的使用） */
  volume: number
  screenShake: boolean
  setVolume(v: number): void
  setScreenShake(on: boolean): void
}

/** 設定（P6 會加上持久化與按鍵設定）。 */
export const useSettingsStore = create<SettingsState>((set) => ({
  volume: 0.8,
  screenShake: true,
  setVolume: (volume) => set({ volume }),
  setScreenShake: (screenShake) => set({ screenShake }),
}))
