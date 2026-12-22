/** 同機雙人合作的規則（純邏輯，不依賴 Phaser）。見 GAME_DESIGN §4.8。 */
import type { KeyMap } from './keyBindings'

/** 0 = 1P、1 = 2P */
export type SeatIndex = 0 | 1

/** 倒下後幾秒回到隊友身邊 */
export const DOWN_TIME = 3
/** 變成泡泡飛回隊友身邊要幾秒 */
export const FLY_TIME = 0.6
/** 離開畫面、或被畫面邊緣擋住多久就飛回隊友身邊 */
export const STRAY_TIME = 1.5
/** 玩家中心離畫面左右邊緣至少這麼遠 */
const EDGE_MARGIN = 14
/** 上面那位離畫面上緣至少這麼遠 */
const TOP_MARGIN = 70

/** 兩人共用一個鍵盤的固定按鍵（單人的方向鍵 + Z/X/C 會和 WASD 擠在一起）。 */
export const COOP_KEYS: Record<SeatIndex, KeyMap> = {
  0: {
    left: ['LEFT'],
    right: ['RIGHT'],
    up: ['UP'],
    down: ['DOWN'],
    jump: ['K'],
    action: ['L'],
    drop: ['O'],
    pause: ['ESC'],
  },
  1: {
    left: ['A'],
    right: ['D'],
    up: ['W'],
    down: ['S'],
    jump: ['F'],
    action: ['G'],
    drop: ['T'],
    pause: [],
  },
}

/** 這個座位用第幾支手把（null = 只用鍵盤）：一支給 2P，兩支各用一支。 */
export function coopPad(seat: SeatIndex, connected: number): number | null {
  if (connected >= 2) return seat
  return connected === 1 && seat === 1 ? 0 : null
}

interface Point {
  x: number
  y: number
}

/** 鏡頭看的位置：兩人的中點；上下差太多時保證看得到上面那位（下面的會飛上來）。 */
export function coopFocus(a: Point, b: Point, viewH: number): Point {
  return {
    x: (a.x + b.x) / 2,
    y: Math.min((a.y + b.y) / 2, Math.min(a.y, b.y) + viewH / 2 - TOP_MARGIN),
  }
}

/**
 * 畫面左右邊緣擋人：回傳允許的 x。只擋「往外走」，不會把人往內推（免得塞進牆裡）；
 * 畫面邊緣就是關卡邊緣時不擋，交給關卡的牆。
 */
export function edgeBlock(
  prevX: number,
  x: number,
  camX: number,
  viewW: number,
  levelW: number,
): number {
  const left = camX - viewW / 2
  const right = camX + viewW / 2
  if (left > 0 && x < left + EDGE_MARGIN) return Math.max(x, Math.min(prevX, left + EDGE_MARGIN))
  if (right < levelW && x > right - EDGE_MARGIN)
    return Math.min(x, Math.max(prevX, right - EDGE_MARGIN))
  return x
}

export function offView(p: Point, cam: Point, viewW: number, viewH: number): boolean {
  return Math.abs(p.x - cam.x) > viewW / 2 || Math.abs(p.y - cam.y) > viewH / 2
}
