/** 存檔資料結構與純邏輯（不碰 localStorage，方便測試）。 */
import { HIDDEN_WORLD, LEVEL_NODES } from '../game/levels/worlds'

export type CharacterId = 'blue' | 'black'

export const SLOT_COUNT = 3

export interface LevelRecord {
  /** 收集過的警徽碎片編號（1–3，歷次累積） */
  shards: number[]
  /** 單次最多拿到的星星 */
  bestStars: number
  /** 最佳時間（秒），依角色分開 */
  bestTime: Partial<Record<CharacterId, number>>
}

export interface SaveSlot {
  createdAt: number
  updatedAt: number
  /** 已通關關卡（key = LevelNode.id） */
  levels: Record<string, LevelRecord>
  /** 已取得的極光碎片（世界編號，BOSS 掉落） */
  auroraShards: number[]
  unlockedCharacters: CharacterId[]
  /** 目前選的角色（標題畫面 / 世界地圖可換） */
  character: CharacterId
  /** 劇情旗標（P7 以後使用） */
  flags: Record<string, boolean>
}

export interface ClearResult {
  stars: number
  shards: number[]
  /** 秒；null = 不列入最佳時間（雙人合作） */
  time: number | null
}

export function newSlot(now: number): SaveSlot {
  return {
    createdAt: now,
    updatedAt: now,
    levels: {},
    auroraShards: [],
    unlockedCharacters: ['blue'],
    character: 'blue',
    flags: {},
  }
}

const union = (a: number[], b: number[]) => [...new Set([...a, ...b])].sort((x, y) => x - y)

/** 通關一關：碎片累積、星星取最高、時間取最快。回傳新的存檔（不修改原本的）。 */
export function applyClear(
  slot: SaveSlot,
  levelId: string,
  result: ClearResult,
  character: CharacterId,
  now: number,
): SaveSlot {
  const prev = slot.levels[levelId]
  const best = prev?.bestTime[character]
  const record: LevelRecord = {
    shards: union(prev?.shards ?? [], result.shards),
    bestStars: Math.max(prev?.bestStars ?? 0, result.stars),
    bestTime:
      result.time === null
        ? { ...prev?.bestTime }
        : {
            ...prev?.bestTime,
            [character]: best === undefined ? result.time : Math.min(best, result.time),
          },
  }
  return { ...slot, updatedAt: now, levels: { ...slot.levels, [levelId]: record } }
}

/** 存檔目前用哪個角色（沒存檔、或選到還沒解鎖的都退回藍企鵝）。 */
export const characterOf = (slot: SaveSlot | null): CharacterId =>
  slot && slot.unlockedCharacters.includes(slot.character) ? slot.character : 'blue'

/** 雙人合作開放了嗎：打倒最終 BOSS、救出黑企鵝之後。 */
export const canCoop = (slot: SaveSlot | null): boolean =>
  !!slot?.unlockedCharacters.includes('black')

/** 這個角色通關過這一關嗎（有最佳時間就是）。 */
export const clearedBy = (slot: SaveSlot | null, levelId: string, c: CharacterId): boolean =>
  slot?.levels[levelId]?.bestTime[c] !== undefined

export const isCleared = (slot: SaveSlot | null, levelId: string): boolean =>
  !!slot && levelId in slot.levels

export const hasShard = (slot: SaveSlot | null, levelId: string, shard: number): boolean =>
  slot?.levels[levelId]?.shards.includes(shard) ?? false

export const shardCount = (slot: SaveSlot | null, levelId: string): number =>
  slot?.levels[levelId]?.shards.length ?? 0

const MAIN_LEVELS = LEVEL_NODES.filter((n) => n.kind === 'level' && n.world !== HIDDEN_WORLD)

/** W1–W6 一共有幾個警徽碎片（每關 3 個） */
export const MAX_SHARDS = MAIN_LEVELS.length * 3

/** W1–W6 收集到的警徽碎片（隱藏世界的不算）。 */
export const totalShards = (slot: SaveSlot): number =>
  MAIN_LEVELS.reduce((n, l) => n + shardCount(slot, l.id), 0)

/** 隱藏世界 W7 開放了嗎：救出黑企鵝，而且收齊 W1–W6 的警徽碎片。 */
export const darkSideOpen = (slot: SaveSlot | null): boolean =>
  !!slot && isCleared(slot, 'w6-boss') && totalShards(slot) >= MAX_SHARDS

/** 最近玩過的存檔欄位（沒有存檔回傳 null）。 */
export function latestSlotIndex(slots: (SaveSlot | null)[]): number | null {
  let best = -1
  slots.forEach((s, i) => {
    if (s && (best < 0 || s.updatedAt > (slots[best]?.updatedAt ?? 0))) best = i
  })
  return best < 0 ? null : best
}

// ───────────── 讀檔 / 版本遷移 ─────────────

/** 目前的存檔版本。改結構時 +1，並在 migrateProgress 補上舊版轉換。 */
export const PROGRESS_VERSION = 2

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object'
const numberList = (v: unknown): number[] =>
  Array.isArray(v) ? v.filter((n): n is number => typeof n === 'number') : []

function sanitizeSlot(raw: unknown): SaveSlot | null {
  if (!isObject(raw)) return null
  const levels: Record<string, LevelRecord> = {}
  if (isObject(raw.levels)) {
    for (const [id, rec] of Object.entries(raw.levels)) {
      if (!isObject(rec)) continue
      const bestTime: LevelRecord['bestTime'] = {}
      if (isObject(rec.bestTime)) {
        for (const c of ['blue', 'black'] as const) {
          const t = rec.bestTime[c]
          if (typeof t === 'number') bestTime[c] = t
        }
      }
      levels[id] = {
        shards: numberList(rec.shards),
        bestStars: typeof rec.bestStars === 'number' ? rec.bestStars : 0,
        bestTime,
      }
    }
  }
  const now = Date.now()
  const characters = Array.isArray(raw.unlockedCharacters)
    ? raw.unlockedCharacters.filter((c): c is CharacterId => c === 'blue' || c === 'black')
    : []
  const flags: Record<string, boolean> = {}
  if (isObject(raw.flags))
    for (const [k, v] of Object.entries(raw.flags)) if (typeof v === 'boolean') flags[k] = v
  return {
    createdAt: typeof raw.createdAt === 'number' ? raw.createdAt : now,
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : now,
    levels,
    auroraShards: numberList(raw.auroraShards),
    unlockedCharacters: characters.includes('blue') ? characters : ['blue', ...characters],
    character: raw.character === 'black' ? 'black' : 'blue',
    flags,
  }
}

/** 補齊成固定欄位數、丟掉壞資料。 */
export function sanitizeSlots(raw: unknown): (SaveSlot | null)[] {
  const list = Array.isArray(raw) ? raw : []
  return Array.from({ length: SLOT_COUNT }, (_, i) => sanitizeSlot(list[i]))
}

/** zustand persist 的 migrate：v1 → v2 只多了 character，由 sanitizeSlots 補預設值。 */
export function migrateProgress(persisted: unknown): { slots: (SaveSlot | null)[] } {
  return { slots: sanitizeSlots(isObject(persisted) ? persisted.slots : null) }
}
