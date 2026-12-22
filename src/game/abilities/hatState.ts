import type { AbilityId } from './types'

/**
 * 帽子狀態機（純邏輯）：
 *   none ─套索收進帽子→ full ─吸收→ ability（帶能力的敵人）或回 none（沒能力就只是吃掉）
 *                       └─吐星星→ none
 *   ability ─受傷→ none（能力帽彈飛，lost = abilityId）；─丟棄→ none（留在地上，lost = abilityId）；─撿回→ ability
 * 帽子鼓鼓（full）時受傷不會失去收進去的東西。
 */
export type HatState =
  | { kind: 'none' }
  | { kind: 'full'; abilityId: AbilityId | null }
  | { kind: 'ability'; abilityId: AbilityId }

export const HAT_NONE: HatState = { kind: 'none' }

/** 套索收進帽子：只有空帽子能收。 */
export function grab(s: HatState, abilityId: AbilityId | null): HatState {
  return s.kind === 'none' ? { kind: 'full', abilityId } : s
}

/** 吸收（↓）：full → 獲得能力，或沒有能力就只是吃掉。 */
export function swallow(s: HatState): { state: HatState; gained: AbilityId | null } {
  if (s.kind !== 'full') return { state: s, gained: null }
  if (s.abilityId === null) return { state: HAT_NONE, gained: null }
  return { state: { kind: 'ability', abilityId: s.abilityId }, gained: s.abilityId }
}

/** 吐星星（X）：full → none。 */
export function spit(s: HatState): { state: HatState; spat: boolean } {
  return s.kind === 'full' ? { state: HAT_NONE, spat: true } : { state: s, spat: false }
}

/** 受傷：能力帽彈飛（lost 為彈出的能力）。 */
export function hurt(s: HatState): { state: HatState; lost: AbilityId | null } {
  return s.kind === 'ability' ? { state: HAT_NONE, lost: s.abilityId } : { state: s, lost: null }
}

/** 主動丟棄能力（C）：lost 為丟到地上的能力。 */
export function discard(s: HatState): { state: HatState; lost: AbilityId | null } {
  return s.kind === 'ability' ? { state: HAT_NONE, lost: s.abilityId } : { state: s, lost: null }
}

/** 撿回彈飛的能力帽：帽子鼓鼓時撿不了；已有別的能力就換成撿到的。 */
export function recover(s: HatState, abilityId: AbilityId): HatState {
  return s.kind === 'full' ? s : { kind: 'ability', abilityId }
}
