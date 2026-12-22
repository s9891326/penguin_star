/** BOSS 的純邏輯（階段、招式順序、冰柱位置），不依賴 Phaser，方便測試。 */

export type BossPhase = 1 | 2

/** 血量降到一半以下進入第二階段（變快、加招）。 */
export function bossPhase(hp: number, maxHp: number): BossPhase {
  return hp <= maxHp / 2 ? 2 : 1
}

/** 招式表：第一招是「丟出可以套的東西」；第二階段多解鎖幾招。 */
export type MoveSet<T extends string> = Record<BossPhase, readonly T[]>

/**
 * 出招順序：每 every 招一定有一次第一招（玩家才一直有東西可以套），
 * 中間從其餘的招式洗牌輪流，全部出過一遍才會重來，也不會連續出同一招。
 */
export class AttackDeck<T extends string> {
  private readonly moves: MoveSet<T>
  private readonly every: number
  private readonly rand: () => number
  private count = 0
  private bag: T[] = []
  private phase: BossPhase = 1
  private last: T | null = null

  constructor(moves: MoveSet<T>, every = 3, rand: () => number = Math.random) {
    this.moves = moves
    this.every = every
    this.rand = rand
  }

  next(phase: BossPhase): T {
    const [first, ...rest] = this.moves[phase]
    if (this.count++ % this.every === 0) return first
    if (this.bag.length === 0 || phase !== this.phase) {
      this.phase = phase
      this.bag = rest
        .map((move) => ({ move, at: this.rand() }))
        .sort((a, b) => a.at - b.at)
        .map((m) => m.move)
      if (this.bag[0] === this.last) this.bag.push(this.bag.shift()!)
    }
    this.last = this.bag.shift()!
    return this.last
  }
}

const withExtra = <T extends string>(base: readonly T[], ...extra: T[]): MoveSet<T> => ({
  1: base,
  2: [...base, ...extra],
})

/** 滾雪球大熊：丟小雪球、滾大雪球、跳起震地、腹滑衝撞；半血後多了雪球連投。 */
export type BearAttack = 'throw' | 'roll' | 'quake' | 'slide' | 'volley'
export const BEAR_MOVES = withExtra<BearAttack>(['throw', 'roll', 'quake', 'slide'], 'volley')

/** 每個階段的數值。 */
export const BEAR_PHASES: Record<
  BossPhase,
  {
    rest: number
    ballSpeed: number
    balls: number
    icicles: number
    throws: number
    slideSpeed: number
  }
> = {
  1: { rest: 1.3, ballSpeed: 120, balls: 1, icicles: 3, throws: 1, slideSpeed: 200 },
  2: { rest: 0.8, ballSpeed: 175, balls: 2, icicles: 5, throws: 2, slideSpeed: 260 },
}

/**
 * 冰柱掉落的 x：在 [min, max] 之間平均切成 count 段，每段隨機挑一個點（rand 回傳 0–1），
 * 所以不會全擠在一起，也保證留得出縫隙。
 */
export function icicleXs(min: number, max: number, count: number, rand: () => number): number[] {
  const slot = (max - min) / count
  return Array.from({ length: count }, (_, i) => min + slot * (i + 0.15 + rand() * 0.7))
}

/** 響尾蛇鏢客：射飛鏢（丟滾草球）、衝撞、地刺、撲跳震地；半血後多了一圈飛鏢。 */
export type SnakeAttack = 'dart' | 'dash' | 'spikes' | 'leap' | 'rattle'
export const SNAKE_MOVES = withExtra<SnakeAttack>(['dart', 'dash', 'spikes', 'leap'], 'rattle')

/** 響尾蛇鏢客每個階段的數值。 */
export const SNAKE_PHASES: Record<
  BossPhase,
  { rest: number; darts: number; dashSpeed: number; spikes: number; tumbleweeds: number }
> = {
  1: { rest: 1.2, darts: 3, dashSpeed: 210, spikes: 3, tumbleweeds: 1 },
  2: { rest: 0.75, darts: 5, dashSpeed: 290, spikes: 5, tumbleweeds: 2 },
}

/** 貓頭鷹魔術師：魔術牌（變魔法球）、消失俯衝、羽毛雨、橫向羽毛；半血後會連續俯衝三次。 */
export type OwlAttack = 'cards' | 'vanish' | 'feathers' | 'gale' | 'blink'
export const OWL_MOVES = withExtra<OwlAttack>(['cards', 'vanish', 'feathers', 'gale'], 'blink')

/** 貓頭鷹魔術師每個階段的數值：魔術牌數、消失後落下的速度、羽毛數、魔法球數、橫向羽毛數。 */
export const OWL_PHASES: Record<
  BossPhase,
  { rest: number; cards: number; diveSpeed: number; feathers: number; orbs: number; gale: number }
> = {
  1: { rest: 1.2, cards: 3, diveSpeed: 330, feathers: 5, orbs: 1, gale: 4 },
  2: { rest: 0.75, cards: 5, diveSpeed: 440, feathers: 8, orbs: 2, gale: 6 },
}

/** 鮟鱇燈籠王：光球（變河豚球）、衝撞、氣泡柱、由一側掃到另一側的泡泡雨；半血後會來回衝兩次。 */
export type AnglerAttack = 'lights' | 'lunge' | 'geysers' | 'rain' | 'double'
export const ANGLER_MOVES = withExtra<AnglerAttack>(
  ['lights', 'lunge', 'geysers', 'rain'],
  'double',
)

/** 鮟鱇燈籠王每個階段的數值：光球數、衝撞速度、氣泡柱數、河豚球數。 */
export const ANGLER_PHASES: Record<
  BossPhase,
  { rest: number; lights: number; lungeSpeed: number; geysers: number; orbs: number }
> = {
  1: { rest: 1.2, lights: 3, lungeSpeed: 220, geysers: 3, orbs: 1 },
  2: { rest: 0.75, lights: 5, lungeSpeed: 300, geysers: 5, orbs: 2 },
}

/** 機械布穀鳥：報時（變齒輪球）、俯衝、滾齒輪、像時針一樣繞圈的音符；半血後會飛過上空投彈。 */
export type CuckooAttack = 'chime' | 'swoop' | 'gears' | 'clock' | 'bombs'
export const CUCKOO_MOVES = withExtra<CuckooAttack>(['chime', 'swoop', 'gears', 'clock'], 'bombs')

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

/** 海象男爵：召喚小兵、衝撞、冰錨、跳起震地；半血後多了追著人打的砲擊。 */
export type BaronAttack = 'summon' | 'charge' | 'anchor' | 'stomp' | 'cannon'
export const BARON_MOVES = withExtra<BaronAttack>(['summon', 'charge', 'anchor', 'stomp'], 'cannon')

/** 海象男爵每個階段的數值：召喚的小兵數、衝撞速度、冰錨數。 */
export const BARON_PHASES: Record<
  BossPhase,
  { rest: number; pirates: number; chargeSpeed: number; anchors: number }
> = {
  1: { rest: 1.2, pirates: 1, chargeSpeed: 210, anchors: 1 },
  2: { rest: 0.75, pirates: 2, chargeSpeed: 290, anchors: 3 },
}

/** 暗霧星靈：彈幕（放霧球）、分身、觸手、螺旋彈；半血後多了黑霧雨。 */
export type SpiritAttack = 'barrage' | 'clones' | 'tentacle' | 'spiral' | 'rain'
export const SPIRIT_MOVES = withExtra<SpiritAttack>(
  ['barrage', 'clones', 'tentacle', 'spiral'],
  'rain',
)

/** 暗霧星靈每個階段的數值：彈幕發數、分身數、觸手數、霧球數。 */
export const SPIRIT_PHASES: Record<
  BossPhase,
  { rest: number; bullets: number; clones: number; tentacles: number; orbs: number }
> = {
  1: { rest: 1.2, bullets: 8, clones: 2, tentacles: 1, orbs: 1 },
  2: { rest: 0.8, bullets: 12, clones: 3, tentacles: 3, orbs: 2 },
}

/** 暗影藍企鵝：平常鏡像移動，中間穿插吐黑星、影子套索、影子衝刺；半血後多了跳起重壓。 */
export type ShadowAttack = 'stars' | 'lasso' | 'dash' | 'slam'
export const SHADOW_MOVES = withExtra<ShadowAttack>(['stars', 'lasso', 'dash'], 'slam')

/** 小頭目隊長：丟小球連跳、重壓、散射；半血後多了衝撞。 */
export type CaptainAttack = 'hops' | 'slam' | 'spray' | 'rush'
export const CAPTAIN_MOVES = withExtra<CaptainAttack>(['hops', 'slam', 'spray'], 'rush')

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
