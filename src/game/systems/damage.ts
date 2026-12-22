/** 受傷無敵時間（秒）。 */
export const INVULN_TIME = 1.2
const BLINK_HZ = 6

export interface Hurtable {
  hurt(knockDir: 1 | -1): void
  /** 這一刻打不中（影子衝刺中） */
  readonly invincible?: boolean
  rig: { setAlpha(a: number): unknown }
}

/**
 * 玩家受傷規則：被打中 → 擊退 + 無敵 1.2 秒（期間閃爍、不會再受傷）。
 * 不依賴 Phaser，方便測試；實際扣血 / 搖晃畫面由 onHit 處理。
 */
export class DamageSystem {
  private left = 0
  private target: Hurtable
  private onHit: (knockDir: 1 | -1) => void
  private reduceFlash: () => boolean

  /** reduceFlash：設定的「減少閃爍」；開啟時無敵期間不閃爍，改成固定半透明。 */
  constructor(
    target: Hurtable,
    onHit: (knockDir: 1 | -1) => void,
    reduceFlash: () => boolean = () => false,
  ) {
    this.target = target
    this.onHit = onHit
    this.reduceFlash = reduceFlash
  }

  get invulnerable() {
    return this.left > 0
  }

  /** 嘗試造成一次傷害；無敵中回傳 false。 */
  tryHit(knockDir: 1 | -1): boolean {
    if (this.left > 0 || this.target.invincible) return false
    this.left = INVULN_TIME
    this.target.hurt(knockDir)
    this.onHit(knockDir)
    return true
  }

  /** 給一段無敵時間（雙人模式復活、飛回隊友身邊時）。 */
  protect() {
    this.left = INVULN_TIME
  }

  update(dt: number) {
    if (this.left <= 0) return
    this.left = Math.max(0, this.left - dt)
    const dim = this.reduceFlash() ? 0.6 : Math.floor(this.left * BLINK_HZ * 2) % 2 ? 0.35 : 1
    this.target.rig.setAlpha(this.left > 0 ? dim : 1)
  }

  /** 重生 / 死亡時清掉無敵與閃爍。 */
  reset() {
    this.left = 0
    this.target.rig.setAlpha(1)
  }
}
