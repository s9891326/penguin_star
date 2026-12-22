import { useProgressStore } from '../../store/progressStore'
import { useSettingsStore } from '../../store/settingsStore'
import type { Command } from './commandState'
import { keyLabel } from './keyBindings'
import type { KeyMap } from './keyBindings'

/** 觸控裝置上的提示名稱：和 TouchControls 的按鈕 / 搖桿方向一致 */
export const TOUCH_LABELS: Record<Command, string> = {
  left: '←',
  right: '→',
  up: '↑',
  down: '↓',
  jump: '跳',
  action: '動作',
  drop: '丟帽',
  pause: '暫停',
}

/** 教學提示文字裡的 {jump}、{action}… 換成目前設定的按鍵名稱（取第一個鍵）。純函式。 */
export function formatHint(text: string, keys: KeyMap, onTouch = false): string {
  return text.replace(/\{(\w+)\}/g, (whole, command: string) => {
    if (onTouch) return TOUCH_LABELS[command as Command] ?? whole
    const name = keys[command as Command]?.[0]
    return name ? keyLabel(name) : whole
  })
}

const seenWithoutSave = new Set<string>()
const flag = (id: string) => `hint:${id}`

/** 這個提示在目前存檔看過了嗎？（開發頁沒有存檔：只記在這次網頁開啟期間） */
export function hintSeen(id: string): boolean {
  const { slots, activeSlot } = useProgressStore.getState()
  const slot = activeSlot === null ? null : slots[activeSlot]
  return slot ? slot.flags[flag(id)] === true : seenWithoutSave.has(id)
}

export function markHintSeen(id: string) {
  const { activeSlot, setFlag } = useProgressStore.getState()
  if (activeSlot === null) seenWithoutSave.add(id)
  else setFlag(flag(id))
}

/** 設定裡有開教學提示、且這個提示還沒看過才顯示。 */
export function shouldShowHint(id: string): boolean {
  return useSettingsStore.getState().tutorialHints && !hintSeen(id)
}
