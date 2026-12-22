/** 世界與關卡節點（世界地圖用）。純資料與純邏輯，不依賴 Phaser / React。 */

export interface WorldDef {
  id: number
  name: string
  boss: string
  /** 世界地圖上這個區塊的底色 */
  color: string
}

/** GAME_DESIGN §5：W1–W6（W7 隱藏世界在 P15）。每個世界 3 個一般關卡 + 1 個 BOSS 關。 */
export const WORLDS: WorldDef[] = [
  { id: 1, name: '雪松小鎮', boss: '滾雪球大熊', color: '#dff1fb' },
  { id: 2, name: '仙人掌峽谷', boss: '響尾蛇鏢客', color: '#f7e3c0' },
  { id: 3, name: '極光森林', boss: '貓頭鷹魔術師', color: '#d7efd9' },
  { id: 4, name: '珊瑚冰宮', boss: '鮟鱇燈籠王', color: '#cfe8f0' },
  { id: 5, name: '雲端鐘塔', boss: '機械布穀鳥', color: '#e5def5' },
  { id: 6, name: '暴風要塞', boss: '海象男爵', color: '#d5d9e3' },
]

export interface LevelNode {
  /** 存檔用的穩定編號，例如 'w1-1'、'w1-boss' */
  id: string
  world: number
  kind: 'level' | 'boss'
  /** 顯示名稱，例如 '1-1'、'BOSS' */
  label: string
  /** public/levels/<file>.tmj；null = 還沒做（P10 起陸續補上） */
  file: string | null
}

export const LEVELS_PER_WORLD = 3

/** 已經有關卡檔的世界（W6 起在 P11 以後補上）。 */
const BUILT_WORLDS = new Set([1, 2, 3, 4, 5])

/** 全部節點，依遊玩順序排列（W1-1 … W1-BOSS、W2-1 …）。 */
export const LEVEL_NODES: LevelNode[] = WORLDS.flatMap((w) => [
  ...Array.from({ length: LEVELS_PER_WORLD }, (_, i): LevelNode => ({
    id: `w${w.id}-${i + 1}`,
    world: w.id,
    kind: 'level',
    label: `${w.id}-${i + 1}`,
    file: BUILT_WORLDS.has(w.id) ? `w${w.id}_${i + 1}` : null,
  })),
  {
    id: `w${w.id}-boss`,
    world: w.id,
    kind: 'boss',
    label: 'BOSS',
    file: BUILT_WORLDS.has(w.id) ? `w${w.id}_boss` : null,
  },
])

/** 這個節點是否已解鎖：第一個永遠開放，其餘要前一個節點通關。 */
export function isUnlocked(index: number, isCleared: (id: string) => boolean): boolean {
  return index <= 0 || (index < LEVEL_NODES.length && isCleared(LEVEL_NODES[index - 1].id))
}

/** 解鎖且關卡檔已存在才進得去。 */
export function isPlayable(index: number, isCleared: (id: string) => boolean): boolean {
  return LEVEL_NODES[index]?.file != null && isUnlocked(index, isCleared)
}

/** 「繼續」時企鵝站的位置：第一個還沒通關的節點（全通關則停在最後一個）。 */
export function frontierIndex(isCleared: (id: string) => boolean): number {
  const i = LEVEL_NODES.findIndex((n) => !isCleared(n.id))
  return i < 0 ? LEVEL_NODES.length - 1 : i
}

// ───────────── 地圖座標（百分比，0–100） ─────────────

export interface Pt {
  x: number
  y: number
}

const COLS = 3
const NODES_PER_WORLD = LEVELS_PER_WORLD + 1
const ROW_TOP = [8, 46]
const ROW_HEIGHT = 36

/** 世界區塊在地圖上的位置：3 欄 × 2 列的蛇形（第二列由右往左走）。 */
export function worldRegion(world: number): { x: number; y: number; w: number; h: number } {
  const i = world - 1
  const row = Math.floor(i / COLS)
  const col = row % 2 === 0 ? i % COLS : COLS - 1 - (i % COLS)
  const w = 100 / COLS
  return { x: col * w, y: ROW_TOP[row], w, h: ROW_HEIGHT }
}

/** 節點中心（百分比）。同一世界內左右鋸齒排列，第二列方向相反，整條路線連續不交叉。 */
export function nodePosition(index: number): Pt {
  const node = LEVEL_NODES[index]
  const local = index % NODES_PER_WORLD
  const reversed = Math.floor((node.world - 1) / COLS) % 2 === 1
  const region = worldRegion(node.world)
  const fx = 0.16 + (0.68 * local) / (NODES_PER_WORLD - 1)
  const fy = local % 2 === 0 ? 0.68 : 0.32
  return {
    x: region.x + region.w * (reversed ? 1 - fx : fx),
    y: region.y + region.h * fy,
  }
}

export const NODE_POINTS: Pt[] = LEVEL_NODES.map((_, i) => nodePosition(i))

// ───────────── 企鵝沿路線走 ─────────────

/** 路線參數 p（0 = 第一個節點，1.5 = 第一、二個節點的中點）對應的座標。 */
export function pointAt(points: Pt[], p: number): Pt {
  const last = points.length - 1
  const s = Math.min(Math.max(Math.floor(p), 0), last - 1)
  const t = Math.min(Math.max(p - s, 0), 1)
  const a = points[s]
  const b = points[s + 1] ?? a
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
}

/** 沿路線朝目標節點前進 dist（與座標同單位），回傳新的路線參數；到達目標就停在目標。 */
export function stepPath(points: Pt[], p: number, target: number, dist: number): number {
  let remain = dist
  let cur = p
  while (remain > 0 && cur !== target) {
    const dir = target > cur ? 1 : -1
    const next = dir > 0 ? Math.floor(cur) + 1 : Math.ceil(cur) - 1
    const seg = dir > 0 ? Math.floor(cur) : Math.ceil(cur) - 1
    const len = Math.hypot(points[seg + 1].x - points[seg].x, points[seg + 1].y - points[seg].y)
    const toNext = Math.abs(next - cur) * len
    if (len === 0 || remain >= toNext) {
      cur = next
      remain -= toNext
    } else {
      cur += (dir * remain) / len
      remain = 0
    }
  }
  return cur
}
