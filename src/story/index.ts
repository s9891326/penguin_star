/** 劇本註冊表與觸發規則（純邏輯）。 */
import prequel from './scripts/prequel.json'
import prologue from './scripts/prologue.json'
import w1_clear from './scripts/w1_clear.json'
import w2_clear from './scripts/w2_clear.json'
import w3_clear from './scripts/w3_clear.json'
import w4_clear from './scripts/w4_clear.json'
import w5_clear from './scripts/w5_clear.json'
import w6_baron from './scripts/w6_baron.json'
import w6_ride from './scripts/w6_ride.json'
import ending from './scripts/ending.json'
import w7_open from './scripts/w7_open.json'
import w7_clear from './scripts/w7_clear.json'
import black_w1 from './scripts/black_w1.json'
import black_w4 from './scripts/black_w4.json'
import black_w6 from './scripts/black_w6.json'
import { validateScript } from './schema'
import type { StoryScript } from './schema'

const RAW = [
  prequel,
  prologue,
  w1_clear,
  w2_clear,
  w3_clear,
  w4_clear,
  w5_clear,
  w6_baron,
  w6_ride,
  ending,
  w7_open,
  w7_clear,
  black_w1,
  black_w4,
  black_w6,
]

/** 全部劇本（載入時就驗證，寫錯會立刻丟出指名的錯誤）。 */
export const SCRIPTS: StoryScript[] = RAW.map(validateScript)

export const getScript = (id: string): StoryScript | undefined => SCRIPTS.find((s) => s.id === id)

/** 劇本的標題（劇情回顧清單用） */
export const SCRIPT_TITLES: Record<string, string> = {
  prequel: '前傳：搭檔',
  prologue: '序章：極光祭',
  w1_clear: 'W1 雪松小鎮 通關',
  w2_clear: 'W2 仙人掌峽谷 通關',
  w3_clear: 'W3 極光森林 通關',
  w4_clear: 'W4 珊瑚冰宮 通關',
  w5_clear: 'W5 雲端鐘塔 通關',
  w6_baron: 'W6 男爵清醒',
  w6_ride: 'W6 流星出擊',
  ending: '結局：歡迎回來',
  w7_open: 'W7 暗面星',
  w7_clear: 'W7 影子的名字',
  black_w1: '黑企鵝：雪松小鎮',
  black_w4: '黑企鵝：珊瑚冰宮',
  black_w6: '黑企鵝：再訪要塞',
}

/** 過場插圖的檔名（在 public/art/story/）；沒寫副檔名就是 .png。 */
export const imageFile = (src: string): string => (src.includes('.') ? src : `${src}.png`)

/** 看過的劇情記在存檔旗標 story:<id>。 */
export const seenFlag = (id: string): string => `story:${id}`

interface SlotLike {
  levels: Record<string, unknown>
  flags: Record<string, boolean>
}

export const hasSeen = (slot: SlotLike | null, id: string): boolean =>
  !!slot && slot.flags[seenFlag(id)] === true

/**
 * 現在該播哪一段劇情（沒有就 null）：沒看過前傳就先播（舊存檔也會補播一次），新遊戲再接序章；打倒 W1–W5 的 BOSS 後播該世界的通關劇情。
 * 破關後隱藏世界開放（darkOpen）時播暗面星的開場。一次只回一段，播完寫入旗標後再問一次就會是下一段。
 */
export function pendingStory(slot: SlotLike | null, darkOpen = false): string | null {
  if (!slot) return null
  if (!hasSeen(slot, 'prequel')) return 'prequel'
  if (!hasSeen(slot, 'prologue')) return 'prologue'
  for (let w = 1; w <= 5; w++) {
    const id = `w${w}_clear`
    if (`w${w}-boss` in slot.levels && !hasSeen(slot, id)) return id
  }
  // W6 的男爵清醒、流星出擊是在關卡中途播的；打倒最終 BOSS 回到地圖才播結局
  if ('w6-boss' in slot.levels && !hasSeen(slot, 'ending')) return 'ending'
  if (darkOpen && !hasSeen(slot, 'w7_open')) return 'w7_open'
  if ('w7-boss' in slot.levels && !hasSeen(slot, 'w7_clear')) return 'w7_clear'
  return null
}

/** 用黑企鵝第一次進這些關卡時，先播的專屬台詞（key = LevelNode.id）。 */
const BLACK_LINES: Record<string, string> = {
  'w1-1': 'black_w1',
  'w4-1': 'black_w4',
  'w6-boss': 'black_w6',
}

export function blackStory(slot: SlotLike | null, levelId: string): string | null {
  const id = BLACK_LINES[levelId]
  return slot && id && !hasSeen(slot, id) ? id : null
}

/** 這個存檔看過、可以重看的劇情（依劇本順序）。 */
export const replayableStories = (slot: SlotLike | null): string[] =>
  SCRIPTS.map((s) => s.id).filter((id) => hasSeen(slot, id))
