import { pointInRects } from '../playerLogic'
import type { Geometry } from '../playerLogic'

export interface PatrolInput {
  dir: 1 | -1
  /** 身體中心 x */
  cx: number
  /** 巡邏範圍 [左, 右] */
  patrol: [number, number]
  /** 前方被牆擋住 */
  blocked: boolean
  /** 前方腳下有地面（沒有 = 懸崖） */
  groundAhead: boolean
}

/** 巡邏轉向：走到範圍邊界、碰牆、或前方是懸崖就掉頭。 */
export function patrolDir({ dir, cx, patrol, blocked, groundAhead }: PatrolInput): 1 | -1 {
  if (cx <= patrol[0]) return 1
  if (cx >= patrol[1]) return -1
  return blocked || !groundAhead ? (-dir as 1 | -1) : dir
}

/** (x, y) 這一點是不是站得住的地面（實心地形或單向平台）。 */
export function isGround(geo: Geometry, x: number, y: number): boolean {
  return pointInRects(x, y, geo.solids) || pointInRects(x, y, geo.oneWays)
}
