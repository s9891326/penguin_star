import { frontierIndex } from '../game/levels/worlds'
import { useAppStore } from './appStore'
import { darkSideOpen, isCleared } from './progressLogic'
import { useProgressStore } from './progressStore'

/** 進入存檔欄位：空的就開新遊戲；進世界地圖，企鵝站在第一個還沒通關的節點。 */
export function openSlot(index: number) {
  const progress = useProgressStore.getState()
  if (progress.slots[index]) progress.selectSlot(index)
  else progress.newGame(index)
  const slot = useProgressStore.getState().slots[index]
  useAppStore.getState().enterMap(frontierIndex((id) => isCleared(slot, id), darkSideOpen(slot)))
}
