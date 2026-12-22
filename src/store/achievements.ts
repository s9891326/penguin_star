/** 成就：清單與判斷（純邏輯，規則見 GAME_DESIGN §4.11）。達成後記在存檔旗標 `ach:<id>`。 */
import { allAbilities } from '../game/abilities/registry'
import { HIDDEN_WORLD, LEVEL_NODES, MAIN_NODE_COUNT } from '../game/levels/worlds'
import { RUSH_FIGHTS } from '../game/systems/bossRush'
import { abilityFlag } from '../game/systems/codex'
import type { LevelResultData } from '../game/systems/levelRun'
import { clearedBy, isCleared, MAX_SHARDS, shardCount, totalShards } from './progressLogic'
import type { SaveSlot } from './progressLogic'

type Progress = [have: number, need: number]

export interface Achievement {
  id: string
  name: string
  goal: string
  /** 從存檔就看得出來的進度；沒有 = 只能在過關當下判斷（見 earnedFeats） */
  progress?: (slot: SaveSlot) => Progress
}

const done = (ok: boolean): Progress => [ok ? 1 : 0, 1]

const MAIN_NODES = LEVEL_NODES.slice(0, MAIN_NODE_COUNT)
const DARK_LEVELS = LEVEL_NODES.filter((n) => n.world === HIDDEN_WORLD && n.kind === 'level')
const records = (slot: SaveSlot) => Object.values(slot.levels)

export const ACHIEVEMENTS: readonly Achievement[] = [
  {
    id: 'first-clear',
    name: '新手警長',
    goal: '通關 1-1',
    progress: (s) => done(isCleared(s, 'w1-1')),
  },
  {
    id: 'save-the-star',
    name: '守護星空',
    goal: '打倒 W6 最終 BOSS',
    progress: (s) => done(isCleared(s, 'w6-boss')),
  },
  {
    id: 'dark-side',
    name: '暗面之光',
    goal: '打倒暗影藍企鵝',
    progress: (s) => done(isCleared(s, 'w7-boss')),
  },
  {
    id: 'black-sheriff',
    name: '影子警長',
    goal: '用黑企鵝單人通關 W1–W6 全部關卡',
    progress: (s) => [
      MAIN_NODES.filter((n) => clearedBy(s, n.id, 'black')).length,
      MAIN_NODES.length,
    ],
  },
  {
    id: 'level-shards',
    name: '眼尖的警長',
    goal: '任一關收齊 3 個警徽碎片',
    progress: (s) => [Math.max(0, ...records(s).map((r) => r.shards.length)), 3],
  },
  {
    id: 'all-shards',
    name: '警徽復原',
    goal: '收齊 W1–W6 的警徽碎片',
    progress: (s) => [totalShards(s), MAX_SHARDS],
  },
  {
    id: 'dark-shards',
    name: '暗面收藏家',
    goal: '收齊 W7 的警徽碎片',
    progress: (s) => [
      DARK_LEVELS.reduce((n, l) => n + shardCount(s, l.id), 0),
      DARK_LEVELS.length * 3,
    ],
  },
  {
    id: 'all-abilities',
    name: '帽子大師',
    goal: '取得過全部能力',
    progress: (s) => [
      allAbilities().filter((a) => s.flags[abilityFlag(a.id)]).length,
      allAbilities().length,
    ],
  },
  {
    id: 'star-rain',
    name: '滿天星斗',
    goal: '單關一次拿到 100 顆星星',
    progress: (s) => [Math.min(100, Math.max(0, ...records(s).map((r) => r.bestStars))), 100],
  },
  { id: 'flawless-level', name: '毫髮無傷', goal: '單人無傷通關任一個一般關' },
  { id: 'flawless-boss', name: '完美對決', goal: '單人無傷打倒任一個世界 BOSS' },
  { id: 'coop', name: '最佳拍檔', goal: '雙人合作通關任一關（需要鍵盤或手把）' },
  { id: 'time-trial', name: '分秒必爭', goal: '完成一次計時挑戰' },
  { id: 'boss-rush', name: '連戰連勝', goal: 'BOSS 連戰全部打倒' },
]

export const achievementFlag = (id: string) => `ach:${id}`

export function isEarned(a: Achievement, slot: SaveSlot): boolean {
  if (slot.flags[achievementFlag(a.id)]) return true
  if (!a.progress) return false
  const [have, need] = a.progress(slot)
  return have >= need
}

/** 這次過關達成了哪些「當下才知道」的成就。 */
export function earnedFeats(levelId: string, r: LevelResultData): string[] {
  // 連戰的結果也帶 timeTrial，要先分開
  if (r.rush !== undefined) return r.rush === RUSH_FIGHTS.length ? ['boss-rush'] : []
  const feats: string[] = []
  if (r.coop) feats.push('coop')
  if (r.timeTrial) feats.push('time-trial')
  if (r.flawless && !r.coop) {
    const boss = LEVEL_NODES.find((n) => n.id === levelId)?.kind === 'boss'
    feats.push(boss ? 'flawless-boss' : 'flawless-level')
  }
  return feats
}

/** 還沒記進存檔的新成就（結算時顯示一次，再寫入旗標）。 */
export const newAchievements = (slot: SaveSlot, feats: string[]): Achievement[] =>
  ACHIEVEMENTS.filter(
    (a) => !slot.flags[achievementFlag(a.id)] && (feats.includes(a.id) || isEarned(a, slot)),
  )
