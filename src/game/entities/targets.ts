import type { AbilityId } from '../abilities/types'
import type { Rect } from './playerLogic'

/** 能力對關卡機關的作用：雷電放電、軟木塞命中、工地帽重擊、炸彈爆炸、旋風吹動。 */
export type Interaction = 'zap' | 'cork' | 'smash' | 'blast' | 'gust'

/** 能打到的東西（敵人）：能力、星星子彈、冰塊都透過這個介面傷害目標。 */
export interface HitTarget {
  readonly alive: boolean
  bounds(): Rect
  /** knockDir：攻擊來的方向（+1 = 往右推） */
  damage(amount: number, knockDir: 1 | -1): void
  /** 被冰凍：有實作的目標會變成冰塊；沒實作的就當一般傷害。 */
  freeze?(): void
  /** 被火焰燒到（火焰帽每次噴火都會呼叫）：冰牆靠它融化，敵人不用實作。 */
  burn?(): void
  /** 被某個能力作用到（開關、木樁、裂牆、風扇靠它反應；敵人不用實作）。 */
  interact?(kind: Interaction): void
}

/** 套索能抓的東西。大型 / 帶刺敵人把 grabbable 設為 false。 */
export interface Grabbable extends HitTarget {
  readonly grabbable: boolean
  readonly abilityId?: AbilityId
  /** 抓不動、但套索打到會受傷的（BOSS、帶刺的怪）：傷害值；0 或沒有 = 套索直接穿過去 */
  readonly lassoDamage?: number
  /** 被套索拉著時，每幀把中心移到 (x, y) */
  hold(x: number, y: number): void
  /** 套索中途斷掉（玩家受傷等），恢復自由 */
  release(): void
  /** 被收進帽子 */
  consume(): void
}

/** 關卡提供給玩家的查詢介面。 */
export interface PlayerLink {
  grabbables(): Grabbable[]
  targets(): HitTarget[]
  /** 套索盪勾環的位置（W2 起；中心座標） */
  rings(): { x: number; y: number }[]
  /** 可以爬的藤蔓（W3 起） */
  vines(): Rect[]
}

export const NO_LINK: PlayerLink = {
  grabbables: () => [],
  targets: () => [],
  rings: () => [],
  vines: () => [],
}
