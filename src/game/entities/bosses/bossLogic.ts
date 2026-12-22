/** BOSS 的純邏輯（階段、招式順序、冰柱位置），不依賴 Phaser，方便測試。 */

export type BossPhase = 1 | 2

/** 血量降到一半以下進入第二階段（變快、加招）。 */
export function bossPhase(hp: number, maxHp: number): BossPhase {
  return hp <= maxHp / 2 ? 2 : 1
}

/** 滾雪球大熊的三種招式，照順序輪流使用。 */
export type BearAttack = 'throw' | 'roll' | 'quake'
export const BEAR_ORDER: readonly BearAttack[] = ['throw', 'roll', 'quake']

/** 下一招（第一次從丟小雪球開始，讓玩家一開場就有東西可以套）。 */
export function nextAttack(prev: BearAttack | null): BearAttack {
  if (prev === null) return BEAR_ORDER[0]
  return BEAR_ORDER[(BEAR_ORDER.indexOf(prev) + 1) % BEAR_ORDER.length]
}

/** 每個階段的數值。 */
export const BEAR_PHASES: Record<
  BossPhase,
  { rest: number; ballSpeed: number; balls: number; icicles: number; throws: number }
> = {
  1: { rest: 1.3, ballSpeed: 120, balls: 1, icicles: 3, throws: 1 },
  2: { rest: 0.8, ballSpeed: 175, balls: 2, icicles: 5, throws: 2 },
}

/**
 * 冰柱掉落的 x：在 [min, max] 之間平均切成 count 段，每段隨機挑一個點（rand 回傳 0–1），
 * 所以不會全擠在一起，也保證留得出縫隙。
 */
export function icicleXs(min: number, max: number, count: number, rand: () => number): number[] {
  const slot = (max - min) / count
  return Array.from({ length: count }, (_, i) => min + slot * (i + 0.15 + rand() * 0.7))
}

/** 響尾蛇鏢客的三種招式，照順序輪流使用。 */
export type SnakeAttack = 'dart' | 'dash' | 'spikes'
export const SNAKE_ORDER: readonly SnakeAttack[] = ['dart', 'dash', 'spikes']

/** 下一招（第一次從射飛鏢開始：同時會丟出可以套的滾草球）。 */
export function nextSnakeAttack(prev: SnakeAttack | null): SnakeAttack {
  if (prev === null) return SNAKE_ORDER[0]
  return SNAKE_ORDER[(SNAKE_ORDER.indexOf(prev) + 1) % SNAKE_ORDER.length]
}

/** 響尾蛇鏢客每個階段的數值。 */
export const SNAKE_PHASES: Record<
  BossPhase,
  { rest: number; darts: number; dashSpeed: number; spikes: number; tumbleweeds: number }
> = {
  1: { rest: 1.2, darts: 3, dashSpeed: 210, spikes: 3, tumbleweeds: 1 },
  2: { rest: 0.75, darts: 5, dashSpeed: 290, spikes: 5, tumbleweeds: 2 },
}

/** 貓頭鷹魔術師的三種招式，照順序輪流使用。 */
export type OwlAttack = 'cards' | 'vanish' | 'feathers'
export const OWL_ORDER: readonly OwlAttack[] = ['cards', 'vanish', 'feathers']

/** 下一招（第一次從魔術牌開始：同時會變出可以套的魔法球）。 */
export function nextOwlAttack(prev: OwlAttack | null): OwlAttack {
  if (prev === null) return OWL_ORDER[0]
  return OWL_ORDER[(OWL_ORDER.indexOf(prev) + 1) % OWL_ORDER.length]
}

/** 貓頭鷹魔術師每個階段的數值：魔術牌數、消失後落下的速度、羽毛數、魔法球數。 */
export const OWL_PHASES: Record<
  BossPhase,
  { rest: number; cards: number; diveSpeed: number; feathers: number; orbs: number }
> = {
  1: { rest: 1.2, cards: 3, diveSpeed: 330, feathers: 5, orbs: 1 },
  2: { rest: 0.75, cards: 5, diveSpeed: 440, feathers: 8, orbs: 2 },
}

/** 鮟鱇燈籠王的三種招式，照順序輪流使用。 */
export type AnglerAttack = 'lights' | 'lunge' | 'geysers'
export const ANGLER_ORDER: readonly AnglerAttack[] = ['lights', 'lunge', 'geysers']

/** 下一招（第一次從光球開始：同時會變出可以套的河豚球）。 */
export function nextAnglerAttack(prev: AnglerAttack | null): AnglerAttack {
  if (prev === null) return ANGLER_ORDER[0]
  return ANGLER_ORDER[(ANGLER_ORDER.indexOf(prev) + 1) % ANGLER_ORDER.length]
}

/** 鮟鱇燈籠王每個階段的數值：光球數、衝撞速度、氣泡柱數、河豚球數。 */
export const ANGLER_PHASES: Record<
  BossPhase,
  { rest: number; lights: number; lungeSpeed: number; geysers: number; orbs: number }
> = {
  1: { rest: 1.2, lights: 3, lungeSpeed: 220, geysers: 3, orbs: 1 },
  2: { rest: 0.75, lights: 5, lungeSpeed: 300, geysers: 5, orbs: 2 },
}

/** 機械布穀鳥的三種招式，照順序輪流使用。 */
export type CuckooAttack = 'chime' | 'swoop' | 'gears'
export const CUCKOO_ORDER: readonly CuckooAttack[] = ['chime', 'swoop', 'gears']

/** 下一招（第一次從報時開始：同時會變出可以套的齒輪球）。 */
export function nextCuckooAttack(prev: CuckooAttack | null): CuckooAttack {
  if (prev === null) return CUCKOO_ORDER[0]
  return CUCKOO_ORDER[(CUCKOO_ORDER.indexOf(prev) + 1) % CUCKOO_ORDER.length]
}

/** 機械布穀鳥每個階段的數值：音符數、俯衝速度、每邊滾出來的齒輪數、齒輪球數。 */
export const CUCKOO_PHASES: Record<
  BossPhase,
  { rest: number; notes: number; swoopSpeed: number; gears: number; orbs: number }
> = {
  1: { rest: 1.2, notes: 3, swoopSpeed: 230, gears: 1, orbs: 1 },
  2: { rest: 0.75, notes: 5, swoopSpeed: 310, gears: 2, orbs: 2 },
}

/** 飛鏢扇形的發射角：以 aim 為中心、總寬 spread（弧度）平均分成 count 發。 */
export function dartAngles(aim: number, count: number, spread: number): number[] {
  if (count <= 1) return [aim]
  return Array.from({ length: count }, (_, i) => aim - spread / 2 + (spread * i) / (count - 1))
}

/** 海象男爵的三種招式，照順序輪流使用。 */
export type BaronAttack = 'summon' | 'charge' | 'anchor'
export const BARON_ORDER: readonly BaronAttack[] = ['summon', 'charge', 'anchor']

/** 下一招（第一次從召喚開始：一開場就有小兵可以套）。 */
export function nextBaronAttack(prev: BaronAttack | null): BaronAttack {
  if (prev === null) return BARON_ORDER[0]
  return BARON_ORDER[(BARON_ORDER.indexOf(prev) + 1) % BARON_ORDER.length]
}

/** 海象男爵每個階段的數值：召喚的小兵數、衝撞速度、冰錨數。 */
export const BARON_PHASES: Record<
  BossPhase,
  { rest: number; pirates: number; chargeSpeed: number; anchors: number }
> = {
  1: { rest: 1.2, pirates: 1, chargeSpeed: 210, anchors: 1 },
  2: { rest: 0.75, pirates: 2, chargeSpeed: 290, anchors: 3 },
}

/** 暗霧星靈的三種招式，照順序輪流使用。 */
export type SpiritAttack = 'barrage' | 'clones' | 'tentacle'
export const SPIRIT_ORDER: readonly SpiritAttack[] = ['barrage', 'clones', 'tentacle']

/** 下一招（第一次從彈幕開始：同時會放出可以套的霧球）。 */
export function nextSpiritAttack(prev: SpiritAttack | null): SpiritAttack {
  if (prev === null) return SPIRIT_ORDER[0]
  return SPIRIT_ORDER[(SPIRIT_ORDER.indexOf(prev) + 1) % SPIRIT_ORDER.length]
}

/** 暗霧星靈每個階段的數值：彈幕發數、分身數、觸手數、霧球數。 */
export const SPIRIT_PHASES: Record<
  BossPhase,
  { rest: number; bullets: number; clones: number; tentacles: number; orbs: number }
> = {
  1: { rest: 1.2, bullets: 8, clones: 2, tentacles: 1, orbs: 1 },
  2: { rest: 0.8, bullets: 12, clones: 3, tentacles: 3, orbs: 2 },
}

/** 暗影藍企鵝：平常鏡像移動，中間穿插兩種招式。 */
export type ShadowAttack = 'stars' | 'lasso'
export const SHADOW_ORDER: readonly ShadowAttack[] = ['stars', 'lasso']

/** 下一招（第一次從吐黑星開始：一開場就有東西可以套）。 */
export function nextShadowAttack(prev: ShadowAttack | null): ShadowAttack {
  if (prev === null) return SHADOW_ORDER[0]
  return SHADOW_ORDER[(SHADOW_ORDER.indexOf(prev) + 1) % SHADOW_ORDER.length]
}

/** 暗影藍企鵝每個階段的數值：鏡像延遲（秒）、追上鏡像位置的速度、鏡像幾秒才出招、黑星數、有沒有分身。 */
export const SHADOW_PHASES: Record<
  BossPhase,
  { delay: number; speed: number; mirror: number; stars: number; clone: boolean }
> = {
  1: { delay: 0.6, speed: 280, mirror: 3.2, stars: 1, clone: false },
  2: { delay: 0.4, speed: 360, mirror: 2.4, stars: 2, clone: true },
}

/** 玩家某一刻的位置（腳底中央）。 */
export interface Footprint {
  t: number
  x: number
  feetY: number
}

/** delay 秒前的玩家位置，對場地中線左右翻面；history 依時間由舊到新，不能是空的。 */
export function mirrored(
  history: readonly Footprint[],
  now: number,
  delay: number,
  arena: { x: number; w: number },
): { x: number; feetY: number } {
  let at = history[0]
  for (const f of history) {
    if (f.t > now - delay) break
    at = f
  }
  return { x: arena.x * 2 + arena.w - at.x, feetY: at.feetY }
}
