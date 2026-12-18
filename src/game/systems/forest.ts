import type { Rect } from '../entities/playerLogic'

/** W3 極光森林的機關邏輯（風區陣風、藤蔓、燈光），純函式、不依賴 Phaser。 */

/** 陣風：吹 on 秒、停 off 秒；停風的最後 warn 秒先飄起落葉當預告。 */
export const GUST = { on: 2.4, off: 1.6, warn: 0.5 }
/** 風吹在玩家身上的推力（px/s） */
export const WIND_SPEED = 62

export type GustState = 'blow' | 'warn' | 'calm'

/** 時間 t（秒）時的陣風狀態；offset 讓不同風區錯開。 */
export function gustState(t: number, offset = 0): GustState {
  const cycle = GUST.on + GUST.off
  const p = (((t + offset) % cycle) + cycle) % cycle
  if (p < GUST.on) return 'blow'
  return p >= cycle - GUST.warn ? 'warn' : 'calm'
}

/** 玩家中心 (cx, cy) 抓得到的藤蔓（中心要在藤蔓左右各多 2px 內、上下範圍內）。 */
export function vineAt(vines: Rect[], cx: number, cy: number): Rect | null {
  return (
    vines.find((v) => cx >= v.x - 2 && cx <= v.x + v.w + 2 && cy >= v.y && cy <= v.y + v.h) ?? null
  )
}

/** 光圈半徑（px）：黑暗中看得到多遠。 */
export const LIGHT = { player: 52, fire: 112, lantern: 104 }

/** 玩家身邊的光圈：戴著火焰帽時比較亮。 */
export function playerLight(abilityId: string | null): number {
  return abilityId === 'fire' ? LIGHT.fire : LIGHT.player
}
