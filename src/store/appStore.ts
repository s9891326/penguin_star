import { create } from 'zustand'
import { LEVEL_NODES, MAIN_NODE_COUNT } from '../game/levels/worlds'
import { BOSS_RUSH_ID, RUSH_FIGHTS } from '../game/systems/bossRush'
import { darkSideOpen } from './progressLogic'
import { selectActiveSlot, useProgressStore } from './progressStore'

export type Screen = 'title' | 'slots' | 'map' | 'level'

interface AppState {
  screen: Screen
  /** 正在玩的節點編號（LevelNode.id，BOSS 連戰是 BOSS_RUSH_ID）；不在關卡中（含開發頁）為 null */
  levelId: string | null
  /** 正在玩的地圖檔名（public/levels/<名稱>.tmj），LevelScene 啟動時讀取 */
  levelFile: string | null
  /** 世界地圖：企鵝一開始站的節點 / 一開始要走去的節點（索引） */
  mapAt: number
  mapTo: number
  /** 世界地圖上的「雙人」開關（不存檔） */
  coop: boolean
  setCoop(on: boolean): void
  /** 世界地圖上的「計時挑戰」開關（不存檔）；和雙人互斥 */
  timeTrial: boolean
  setTimeTrial(on: boolean): void
  go(screen: Exclude<Screen, 'level'>): void
  /** 進入世界地圖，企鵝站在 at；to 預設等於 at */
  enterMap(at: number, to?: number): void
  startLevel(levelId: string): void
  /** 開始 BOSS 連戰；at = 企鵝現在站的節點，回地圖時站回去 */
  startBossRush(at: number): void
  /** 從關卡回地圖；advance = 通關後讓企鵝走向下一個節點 */
  leaveLevel(advance?: boolean): void
}

export const useAppStore = create<AppState>((set, get) => ({
  screen: 'title',
  levelId: null,
  levelFile: null,
  mapAt: 0,
  mapTo: 0,
  coop: false,
  setCoop: (coop) => set({ coop, timeTrial: false }),
  timeTrial: false,
  setTimeTrial: (timeTrial) => set({ timeTrial, coop: false }),
  go: (screen) => set({ screen, levelId: null, levelFile: null }),
  enterMap: (at, to = at) =>
    set({
      screen: 'map',
      levelId: null,
      levelFile: null,
      mapAt: at,
      mapTo: to,
      timeTrial: false, // 換存檔後從一般模式開始
    }),
  startLevel: (levelId) => {
    const at = LEVEL_NODES.findIndex((n) => n.id === levelId)
    set({
      screen: 'level',
      levelId,
      levelFile: LEVEL_NODES[at]?.file ?? null,
      mapAt: at,
      mapTo: at,
    })
  },
  startBossRush: (at) =>
    set({
      screen: 'level',
      levelId: BOSS_RUSH_ID,
      levelFile: RUSH_FIGHTS[0],
      mapAt: at,
      mapTo: at,
    }),
  leaveLevel: (advance = false) => {
    const { mapAt } = get()
    // 隱藏世界沒開放時，W6 BOSS 就是最後一站
    const open = darkSideOpen(selectActiveSlot(useProgressStore.getState()))
    const next = Math.min(mapAt + 1, (open ? LEVEL_NODES.length : MAIN_NODE_COUNT) - 1)
    set({ screen: 'map', levelId: null, levelFile: null, mapTo: advance ? next : mapAt })
  },
}))
