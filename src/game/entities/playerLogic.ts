/** 不依賴 Phaser 的純邏輯，方便單元測試。 */

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export type Surface = 'snow' | 'ice'
export interface SolidRect extends Rect {
  surface: Surface
}

/** 關卡碰撞幾何：Player 用它做地面探測、站起空間檢查與下坡貼地。 */
export interface Geometry {
  solids: SolidRect[]
  oneWays: Rect[]
  water: Rect[]
}

const EPS = 0.01

/** 嚴格重疊（剛好貼著不算）。 */
export function overlaps(a: Rect, b: Rect): boolean {
  return (
    a.x + EPS < b.x + b.w && a.x + a.w - EPS > b.x && a.y + EPS < b.y + b.h && a.y + a.h - EPS > b.y
  )
}

/** 讓 value 以最多 step 的幅度靠近 target。 */
export function approach(value: number, target: number, step: number): number {
  return value < target ? Math.min(value + step, target) : Math.max(value - step, target)
}

export function pointInRects(x: number, y: number, rects: Rect[]): boolean {
  return rects.some((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h)
}
