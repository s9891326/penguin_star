/** W4 珊瑚冰宮的機關邏輯（潮汐升降、水流），純函式、不依賴 Phaser。 */

/** 潮汐週期（秒）：高潮停留 → 退潮 → 低潮停留 → 漲潮。 */
export const TIDE = { high: 3, fall: 2, low: 3, rise: 2 }
const TIDE_CYCLE = TIDE.high + TIDE.fall + TIDE.low + TIDE.rise

/** 水流把玩家推動的速度（px/s） */
export const CURRENT_SPEED = 70

const smooth = (x: number) => x * x * (3 - 2 * x)

/** 時間 t（秒）的潮位：1 = 高潮（水最滿）、0 = 低潮；offset 讓不同潮汐區錯開。 */
export function tideLevel(t: number, offset = 0): number {
  const p = (((t + offset) % TIDE_CYCLE) + TIDE_CYCLE) % TIDE_CYCLE
  if (p < TIDE.high) return 1
  if (p < TIDE.high + TIDE.fall) return 1 - smooth((p - TIDE.high) / TIDE.fall)
  if (p < TIDE.high + TIDE.fall + TIDE.low) return 0
  return smooth((p - TIDE.high - TIDE.fall - TIDE.low) / TIDE.rise)
}

export type CurrentDir = 'left' | 'right' | 'up' | 'down'

/** 水流方向 → 單位向量（y 往下為正）。 */
export function currentVector(dir: CurrentDir): { dx: number; dy: number } {
  switch (dir) {
    case 'left':
      return { dx: -1, dy: 0 }
    case 'right':
      return { dx: 1, dy: 0 }
    case 'up':
      return { dx: 0, dy: -1 }
    case 'down':
      return { dx: 0, dy: 1 }
  }
}

/**
 * 潮汐區在潮位 level 時的水面：high = 高潮水面的 y、drop = 低潮時水面比高潮低多少 px、bottom = 水底的 y。
 * 回傳水體的 y 與高度。
 */
export function tideSurface(
  high: number,
  drop: number,
  bottom: number,
  level: number,
): { y: number; h: number } {
  const y = high + drop * (1 - level)
  return { y, h: Math.max(0, bottom - y) }
}
