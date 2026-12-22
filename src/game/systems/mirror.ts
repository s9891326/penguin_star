import type { Command, RawInput } from './commandState'

type Dir = 'left' | 'right'
const OTHER: Record<Dir, Dir> = { left: 'right', right: 'left' }

/**
 * W7 反轉區：←→ 對調。按鍵的意義在「按下的那一刻」決定，按住不放就維持原本的方向，
 * 所以按著 → 走進（走出）反轉區不會突然掉頭、在邊界來回抖動；放開再按才會變。
 */
export class MirrorKeys {
  private held = { left: false, right: false }
  private swapped = { left: false, right: false }

  /** 就地改寫這一幀的原始輸入（raw 與 taps）。 */
  apply(raw: RawInput, taps: Set<Command>, mirrored: boolean) {
    const out = { left: false, right: false }
    const tapped: Dir[] = []
    for (const d of ['left', 'right'] as const) {
      const tap = taps.delete(d)
      if (tap || (raw[d] && !this.held[d])) this.swapped[d] = mirrored
      this.held[d] = raw[d]
      const as = this.swapped[d] ? OTHER[d] : d
      if (raw[d]) out[as] = true
      if (tap) tapped.push(as)
    }
    raw.left = out.left
    raw.right = out.right
    for (const d of tapped) taps.add(d)
  }
}
