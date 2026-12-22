import { describe, expect, it } from 'vitest'
import {
  frontierIndex,
  isPlayable,
  isUnlocked,
  MAIN_NODE_COUNT,
  LEVEL_NODES,
  NODE_POINTS,
  pointAt,
  stepPath,
} from './worlds'

const pts = [
  { x: 0, y: 0 },
  { x: 10, y: 0 },
  { x: 10, y: 10 },
]

describe('worlds：節點與解鎖', () => {
  it('7 個世界 × (3 關 + BOSS) = 28 個節點（主線 24 個），編號不重複', () => {
    expect(LEVEL_NODES).toHaveLength(28)
    expect(MAIN_NODE_COUNT).toBe(24)
    expect(new Set(LEVEL_NODES.map((n) => n.id)).size).toBe(28)
    expect(LEVEL_NODES[0].id).toBe('w1-1')
    expect(LEVEL_NODES[3].kind).toBe('boss')
  })

  it('第一個節點永遠解鎖，其餘要前一個通關', () => {
    const none = () => false
    expect(isUnlocked(0, none)).toBe(true)
    expect(isUnlocked(1, none)).toBe(false)
    expect(isUnlocked(1, (id) => id === 'w1-1')).toBe(true)
    expect(isUnlocked(2, (id) => id === 'w1-1')).toBe(false)
  })

  it('W1 → W2 依序解鎖：通關 W1 BOSS 才開 W2-1', () => {
    expect(isUnlocked(4, (id) => id === 'w1-3')).toBe(false)
    expect(isUnlocked(4, (id) => id === 'w1-boss')).toBe(true)
  })

  it('進得去 = 已解鎖且關卡檔已存在', () => {
    const cleared = (id: string) => id === 'w1-1'
    expect(isPlayable(0, () => false)).toBe(true)
    expect(isPlayable(1, cleared)).toBe(true) // W1-2 已做、W1-1 已通關
    expect(isPlayable(2, cleared)).toBe(false) // W1-3 還沒解鎖
    expect(isPlayable(4, (id) => id === 'w1-boss')).toBe(true) // W2-1 已做（P10）
    expect(isPlayable(8, (id) => id === 'w2-boss')).toBe(true) // W3-1 已做（P10）
    expect(isPlayable(12, (id) => id === 'w3-boss')).toBe(true) // W4-1 已做（P10）
    expect(isPlayable(16, (id) => id === 'w4-boss')).toBe(true) // W5-1 已做（P10）
    expect(isPlayable(20, (id) => id === 'w5-boss')).toBe(true) // W6-1 已做（P11）
  })

  it('「繼續」站在第一個還沒通關的節點；全通關停在最後一個', () => {
    expect(frontierIndex(() => false)).toBe(0)
    expect(frontierIndex((id) => id === 'w1-1' || id === 'w1-2')).toBe(2)
    expect(frontierIndex(() => true)).toBe(MAIN_NODE_COUNT - 1)
    expect(frontierIndex(() => true, true)).toBe(LEVEL_NODES.length - 1)
  })

  it('隱藏世界：沒開放就算 W6 BOSS 通關也進不去，開放後從 W7-1 開始', () => {
    const main = (id: string) => !id.startsWith('w7')
    expect(isUnlocked(MAIN_NODE_COUNT, main)).toBe(false)
    expect(isPlayable(MAIN_NODE_COUNT, main, true)).toBe(true)
    expect(isUnlocked(MAIN_NODE_COUNT + 1, main, true)).toBe(false)
    expect(frontierIndex(main, true)).toBe(MAIN_NODE_COUNT)
  })
})

describe('worlds：地圖座標', () => {
  it('每個節點都在地圖內，同一面的彼此不重疊', () => {
    for (const p of NODE_POINTS) {
      expect(p.x).toBeGreaterThan(0)
      expect(p.x).toBeLessThan(100)
      expect(p.y).toBeGreaterThan(0)
      expect(p.y).toBeLessThan(100)
    }
    for (let i = 0; i < NODE_POINTS.length; i++)
      for (let j = i + 1; j < NODE_POINTS.length; j++) {
        if (i < MAIN_NODE_COUNT !== j < MAIN_NODE_COUNT) continue
        expect(
          Math.hypot(NODE_POINTS[i].x - NODE_POINTS[j].x, NODE_POINTS[i].y - NODE_POINTS[j].y),
        ).toBeGreaterThan(5)
      }
  })

  it('相鄰節點的路段不會太長（路線是連續的；y 要乘 9/16 換成寬度單位）', () => {
    for (let i = 1; i < NODE_POINTS.length; i++)
      expect(
        Math.hypot(
          NODE_POINTS[i].x - NODE_POINTS[i - 1].x,
          ((NODE_POINTS[i].y - NODE_POINTS[i - 1].y) * 9) / 16,
        ),
      ).toBeLessThan(30)
  })
})

describe('worlds：企鵝沿路線走', () => {
  it('pointAt：整數 = 節點、小數 = 路段上的內插', () => {
    expect(pointAt(pts, 0)).toEqual({ x: 0, y: 0 })
    expect(pointAt(pts, 1)).toEqual({ x: 10, y: 0 })
    expect(pointAt(pts, 1.5)).toEqual({ x: 10, y: 5 })
    expect(pointAt(pts, 2)).toEqual({ x: 10, y: 10 })
  })

  it('stepPath：依距離前進，可跨過節點，到目標就停', () => {
    expect(stepPath(pts, 0, 2, 5)).toBeCloseTo(0.5)
    expect(stepPath(pts, 0, 2, 15)).toBeCloseTo(1.5) // 走完第一段 10，第二段走 5 / 10
    expect(stepPath(pts, 0, 2, 999)).toBe(2)
    expect(stepPath(pts, 2, 0, 15)).toBeCloseTo(0.5) // 倒著走
    expect(stepPath(pts, 1, 1, 5)).toBe(1)
  })

  it('stepPath：從路段中間出發也能走到目標節點', () => {
    expect(stepPath(pts, 0.5, 1, 100)).toBe(1)
    expect(stepPath(pts, 1.5, 0, 100)).toBe(0)
  })
})
