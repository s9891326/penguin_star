import { create } from 'zustand'

export const MAX_HP = 6
export const START_LIVES = 3
export const STARS_PER_LIFE = 100

interface SessionData {
  hp: number
  lives: number
  stars: number
  /** 目前持有的能力（null = 沒有） */
  abilityName: string | null
  abilityId: string | null
  /** 帽子鼓鼓（套到東西還沒吸收 / 吐出） */
  hatFull: boolean
  gameOver: boolean
  /** 這一輪已收集的警徽碎片編號（1–3） */
  shards: number[]
}

interface SessionActions {
  takeDamage(amount?: number): void
  heal(amount?: number): void
  addStars(amount?: number): void
  /** 死亡：殘機 -1、血量回滿；殘機用完 → gameOver */
  loseLife(): void
  setAbility(id: string | null, name: string | null): void
  setHatFull(full: boolean): void
  collectShard(index: number): void
  reset(): void
}

const initial = (): SessionData => ({
  hp: MAX_HP,
  lives: START_LIVES,
  stars: 0,
  abilityName: null,
  abilityId: null,
  hatFull: false,
  gameOver: false,
  shards: [],
})

/** 一場遊戲的即時狀態：Phaser 寫入、React HUD 讀取。 */
export const useSessionStore = create<SessionData & SessionActions>((set) => ({
  ...initial(),
  takeDamage: (amount = 1) => set((s) => ({ hp: Math.max(0, s.hp - amount) })),
  heal: (amount = 1) => set((s) => ({ hp: Math.min(MAX_HP, s.hp + amount) })),
  addStars: (amount = 1) =>
    set((s) => {
      const total = s.stars + amount
      return {
        stars: total % STARS_PER_LIFE,
        lives: s.lives + Math.floor(total / STARS_PER_LIFE),
      }
    }),
  loseLife: () => set((s) => ({ lives: s.lives - 1, hp: MAX_HP, gameOver: s.lives - 1 <= 0 })),
  setAbility: (abilityId, abilityName) => set({ abilityId, abilityName }),
  setHatFull: (hatFull) => set({ hatFull }),
  collectShard: (index) =>
    set((s) => (s.shards.includes(index) ? s : { shards: [...s.shards, index] })),
  reset: () => set(initial()),
}))
