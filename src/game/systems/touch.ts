import { emptyRaw } from './commandState'
import type { Command, RawInput } from './commandState'

/** 觸控按鈕 / 虛擬搖桿的狀態。UI 寫入，GameInput 每幀讀取（和鍵盤、手把合併）。 */
export const touch = {
  held: emptyRaw(),
  /** 上次取樣後按下的指令：快速點一下也不會漏掉 */
  taps: new Set<Command>(),
  set(c: Command, down: boolean) {
    if (down && !this.held[c]) this.taps.add(c)
    this.held[c] = down
  },
  tap(c: Command) {
    this.taps.add(c)
  },
  reset() {
    this.held = emptyRaw()
    this.taps.clear()
  },
}

/** 左右很容易觸發；上下要推得比較深，走路時才不會誤觸滑行 / 進門 */
const DEAD_X = 0.3
const DEAD_Y = 0.6

/** 搖桿位移（-1~1，y 往下為正）→ 四個方向指令。純函式。 */
export function stickDirections(
  x: number,
  y: number,
): Pick<RawInput, 'left' | 'right' | 'up' | 'down'> {
  return { left: x < -DEAD_X, right: x > DEAD_X, up: y < -DEAD_Y, down: y > DEAD_Y }
}

/** 主要輸入是手指的裝置（手機、平板）。 */
export const isTouchDevice = () =>
  typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
