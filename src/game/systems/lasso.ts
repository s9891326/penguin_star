/** 套索的飛行與拉回邏輯（純邏輯，不依賴 Phaser）。長度 len 是從手到繩圈的距離。 */

export type LassoPhase = 'idle' | 'out' | 'pull' | 'back'

export interface LassoParams {
  range: number
  outSpeed: number
  /** 抓到東西後拉回的速度 */
  pullSpeed: number
  /** 沒抓到、空收回的速度 */
  backSpeed: number
}

export class Lasso<T> {
  phase: LassoPhase = 'idle'
  len = 0
  target: T | null = null

  get active() {
    return this.phase !== 'idle'
  }

  start() {
    this.phase = 'out'
    this.len = 0
    this.target = null
  }

  /** 中途取消，回傳還被拉著的目標（呼叫端要放開它）。 */
  cancel(): T | null {
    const t = this.target
    this.phase = 'idle'
    this.len = 0
    this.target = null
    return t
  }

  /** 讓繩子立刻改成空收回（目標消失、撞牆）。 */
  retract() {
    if (this.phase !== 'idle') this.phase = 'back'
    this.target = null
  }

  /**
   * 推進一幀。probe(len) 回傳繩圈碰到的目標；blocked(len) 表示繩圈撞到牆。
   * 目標被拉到玩家身上時回傳 caught。
   */
  update(
    dt: number,
    p: LassoParams,
    probe: (len: number) => T | null,
    blocked: (len: number) => boolean,
  ): { caught: T | null } {
    switch (this.phase) {
      case 'out': {
        this.len = Math.min(p.range, this.len + p.outSpeed * dt)
        if (blocked(this.len)) {
          this.phase = 'back'
        } else {
          const hit = probe(this.len)
          if (hit) {
            this.target = hit
            this.phase = 'pull'
          } else if (this.len >= p.range) {
            this.phase = 'back'
          }
        }
        break
      }
      case 'pull': {
        this.len -= p.pullSpeed * dt
        if (this.len <= 0) {
          const caught = this.target
          this.cancel()
          return { caught }
        }
        break
      }
      case 'back': {
        this.len -= p.backSpeed * dt
        if (this.len <= 0) this.cancel()
        break
      }
      case 'idle':
        break
    }
    return { caught: null }
  }
}
