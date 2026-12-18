import { useProgressStore } from '../../store/progressStore'

const seenWithoutSave = new Set<string>()
const flag = (id: string) => `ability:${id}`

/** 這個存檔取得過這個能力嗎？（能力圖鑑用。開發頁沒有存檔：只記在這次網頁開啟期間） */
export function abilitySeen(id: string): boolean {
  const { slots, activeSlot } = useProgressStore.getState()
  const slot = activeSlot === null ? null : slots[activeSlot]
  return slot ? slot.flags[flag(id)] === true : seenWithoutSave.has(id)
}

/** 取得（戴上）能力時記一筆。 */
export function markAbilitySeen(id: string) {
  const { activeSlot, setFlag } = useProgressStore.getState()
  if (activeSlot === null) seenWithoutSave.add(id)
  else setFlag(flag(id))
}
