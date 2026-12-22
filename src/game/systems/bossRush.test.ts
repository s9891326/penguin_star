import { describe, expect, it } from 'vitest'
import { LEVEL_NODES } from '../levels/worlds'
import { BOSS_RUSH_ID, RUSH_FIGHTS } from './bossRush'

describe('BOSS 連戰', () => {
  it('依序包含 W1–W6 每個 BOSS 關，最後是流星射擊戰', () => {
    const bosses = LEVEL_NODES.filter((n) => n.kind === 'boss' && n.world <= 6).map((n) => n.file)
    expect(RUSH_FIGHTS).toEqual([...bosses, 'w6_final', null])
  })
  it('編號不會和世界地圖的節點撞名', () => {
    expect(LEVEL_NODES.some((n) => n.id === BOSS_RUSH_ID)).toBe(false)
  })
})
