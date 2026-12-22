import { create } from 'zustand'
import { CHARACTERS } from '../game/entities/characters'
import type { SeatIndex } from '../game/systems/coop'
import type { CharacterId } from './progressLogic'

export const START_LIVES = 3
export const STARS_PER_LIFE = 100

/** BOSS 血條顯示用（沒有 BOSS 時為 null）。banner = 入場演出中，顯示大名字。 */
export interface BossInfo {
  name: string
  hp: number
  maxHp: number
  banner: boolean
}

/** 一位玩家自己的狀態 */
export interface PlayerStatus {
  /** 這一輪操作的角色，血量上限跟著它 */
  character: CharacterId
  maxHp: number
  hp: number
  /** 目前持有的能力（null = 沒有） */
  abilityName: string | null
  abilityId: string | null
  /** 帽子鼓鼓（套到東西還沒吸收 / 吐出） */
  hatFull: boolean
}

/** 外層是 1P（單人就是自己）；殘機、星星、碎片兩人共用 */
interface SessionData extends PlayerStatus {
  /** 雙人模式的 2P；null = 單人 */
  p2: PlayerStatus | null
  lives: number
  stars: number
  gameOver: boolean
  /** 這一輪已收集的警徽碎片編號（1–3） */
  shards: number[]
  boss: BossInfo | null
  /** 目前顯示的教學提示（已換成實際按鍵），null = 不顯示 */
  hint: string | null
  /** 限時房間剩幾秒（整數，無條件進位）；null = 這個房間不限時 */
  timeLeft: number | null
}

interface SessionActions {
  takeDamage(amount?: number, who?: SeatIndex): void
  heal(amount?: number, who?: SeatIndex): void
  addStars(amount?: number): void
  /** 死亡：殘機 -1、血量回滿；殘機用完 → gameOver */
  loseLife(who?: SeatIndex): void
  setAbility(id: string | null, name: string | null, who?: SeatIndex): void
  setHatFull(full: boolean, who?: SeatIndex): void
  collectShard(index: number): void
  setBoss(boss: BossInfo | null): void
  setHint(hint: string | null): void
  setTimeLeft(seconds: number | null): void
  /** 重置一輪；不給角色 / 雙人 = 沿用目前的 */
  reset(character?: CharacterId, coop?: boolean): void
}

const status = (character: CharacterId): PlayerStatus => ({
  character,
  maxHp: CHARACTERS[character].maxHp,
  hp: CHARACTERS[character].maxHp,
  abilityName: null,
  abilityId: null,
  hatFull: false,
})

const initial = (character: CharacterId = 'blue', coop = false): SessionData => ({
  ...status(character),
  p2: coop ? status(character === 'blue' ? 'black' : 'blue') : null,
  lives: START_LIVES,
  stars: 0,
  gameOver: false,
  shards: [],
  boss: null,
  hint: null,
  timeLeft: null,
})

/** 某個座位的狀態（2P 不在時回 1P 的）。 */
export const seatStatus = (s: SessionData, who: SeatIndex): PlayerStatus => (who === 1 && s.p2) || s

/** 只改某個座位的狀態。 */
const patch = (
  s: SessionData,
  who: SeatIndex,
  fn: (p: PlayerStatus) => Partial<PlayerStatus>,
): Partial<SessionData> => (who === 1 && s.p2 ? { p2: { ...s.p2, ...fn(s.p2) } } : fn(s))

/** 一場遊戲的即時狀態：Phaser 寫入、React HUD 讀取。 */
export const useSessionStore = create<SessionData & SessionActions>((set) => ({
  ...initial(),
  takeDamage: (amount = 1, who = 0) =>
    set((s) => patch(s, who, (p) => ({ hp: Math.max(0, p.hp - amount) }))),
  heal: (amount = 1, who = 0) =>
    set((s) => patch(s, who, (p) => ({ hp: Math.min(p.maxHp, p.hp + amount) }))),
  addStars: (amount = 1) =>
    set((s) => {
      const total = s.stars + amount
      return {
        stars: total % STARS_PER_LIFE,
        lives: s.lives + Math.floor(total / STARS_PER_LIFE),
      }
    }),
  loseLife: (who = 0) =>
    set((s) => ({
      ...patch(s, who, (p) => ({ hp: p.maxHp })),
      lives: s.lives - 1,
      gameOver: s.lives - 1 <= 0,
    })),
  setAbility: (abilityId, abilityName, who = 0) =>
    set((s) => patch(s, who, () => ({ abilityId, abilityName }))),
  setHatFull: (hatFull, who = 0) => set((s) => patch(s, who, () => ({ hatFull }))),
  collectShard: (index) =>
    set((s) => (s.shards.includes(index) ? s : { shards: [...s.shards, index] })),
  setBoss: (boss) => set({ boss }),
  setHint: (hint) => set({ hint }),
  setTimeLeft: (timeLeft) => set({ timeLeft }),
  reset: (character, coop) => set((s) => initial(character ?? s.character, coop ?? s.p2 !== null)),
}))
