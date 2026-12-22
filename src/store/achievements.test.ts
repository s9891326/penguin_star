import { describe, expect, it } from 'vitest'
import { allAbilities } from '../game/abilities/registry'
import { LEVEL_NODES, MAIN_NODE_COUNT } from '../game/levels/worlds'
import { RUSH_FIGHTS } from '../game/systems/bossRush'
import { abilityFlag } from '../game/systems/codex'
import type { LevelResultData } from '../game/systems/levelRun'
import {
  achievementFlag,
  ACHIEVEMENTS,
  earnedFeats,
  isEarned,
  newAchievements,
} from './achievements'
import { newSlot } from './progressLogic'
import type { CharacterId, SaveSlot } from './progressLogic'

const result = (r: Partial<LevelResultData> = {}): LevelResultData => ({
  stars: 0,
  shards: [],
  time: 60,
  ...r,
})
const earned = (slot: SaveSlot) => ACHIEVEMENTS.filter((a) => isEarned(a, slot)).map((a) => a.id)
const clearAll = (nodes: typeof LEVEL_NODES, c: CharacterId, shards = [1, 2, 3]) =>
  Object.fromEntries(
    nodes.map((n) => [
      n.id,
      { shards: n.kind === 'level' ? shards : [], bestStars: 0, bestTime: { [c]: 60 } },
    ]),
  )

describe('從存檔判斷的成就', () => {
  it('新存檔一個都沒有', () => {
    expect(earned(newSlot(0))).toEqual([])
  })
  it('舊存檔直接補發：進度、碎片；黑企鵝要自己通關', () => {
    const slot = { ...newSlot(0), levels: clearAll(LEVEL_NODES.slice(0, MAIN_NODE_COUNT), 'blue') }
    expect(earned(slot)).toEqual(['first-clear', 'save-the-star', 'level-shards', 'all-shards'])
    slot.levels = clearAll(LEVEL_NODES, 'black')
    expect(earned(slot)).toEqual([
      'first-clear',
      'save-the-star',
      'dark-side',
      'black-sheriff',
      'level-shards',
      'all-shards',
      'dark-shards',
    ])
  })
  it('星星 100 顆、能力 8 種，少一個都不算', () => {
    const slot = newSlot(0)
    const [first, ...rest] = allAbilities().map((a) => abilityFlag(a.id))
    slot.levels['w1-2'] = { shards: [], bestStars: 99, bestTime: {} }
    for (const f of rest) slot.flags[f] = true
    expect(earned(slot)).toEqual([])
    slot.levels['w1-2'].bestStars = 100
    slot.flags[first] = true
    expect(earned(slot)).toEqual(['all-abilities', 'star-rain'])
  })
})

describe('過關當下判斷的成就', () => {
  it('無傷：一般關與 BOSS 分開，雙人不算', () => {
    expect(earnedFeats('w1-1', result())).toEqual([])
    expect(earnedFeats('w1-1', result({ flawless: true }))).toEqual(['flawless-level'])
    expect(earnedFeats('w6-boss', result({ flawless: true, final: true }))).toEqual([
      'flawless-boss',
    ])
    expect(earnedFeats('w1-1', result({ flawless: true, coop: true }))).toEqual(['coop'])
  })
  it('連戰要全部打倒，而且不算計時挑戰', () => {
    const rush = (n: number) =>
      earnedFeats('boss-rush', result({ rush: n, timeTrial: true, flawless: true }))
    expect(rush(RUSH_FIGHTS.length)).toEqual(['boss-rush'])
    expect(rush(RUSH_FIGHTS.length - 1)).toEqual([])
    expect(earnedFeats('w1-1', result({ timeTrial: true }))).toEqual(['time-trial'])
  })
  it('記進存檔後不再算新的', () => {
    const slot = newSlot(0)
    slot.levels['w1-1'] = { shards: [], bestStars: 0, bestTime: { blue: 60 } }
    const fresh = newAchievements(slot, ['coop']).map((a) => a.id)
    expect(fresh).toEqual(['first-clear', 'coop'])
    for (const id of fresh) slot.flags[achievementFlag(id)] = true
    expect(newAchievements(slot, ['coop'])).toEqual([])
    expect(earned(slot)).toEqual(fresh)
  })
})
