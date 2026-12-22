/**
 * 關卡用的 Gemini 美術約定路徑（提示詞見 docs/ART_PROMPTS.md）。
 * 圖還沒放進去時載入會失敗，LevelScene 會改用單色佔位。
 */
export const TILESET_PATH = 'art/tilesets/snow.png'

/** 地圖屬性 tileset 對應的貼圖 key 與路徑（snow 沿用 P5 的 'tiles'；其他世界是 tiles-<名稱>） */
export const tilesetKey = (name: string) => (name === 'snow' ? 'tiles' : `tiles-${name}`)
export const tilesetPath = (name: string) => `art/tilesets/${name}.png`

export const SHARD_TEX = 'item-badge-shard'
export const FLAG_ART = {
  goal: { key: 'goal-flag', path: 'art/items/goal_flag.png' },
  checkpoint: { key: 'checkpoint-flag', path: 'art/items/checkpoint_flag.png' },
  door: { key: 'door', path: 'art/items/door.png' },
} as const
export const SHARD_PATH = 'art/items/badge_shard.png'

export const BG_LAYERS = [
  { name: 'far', factor: 0.1 },
  { name: 'mid', factor: 0.3 },
  { name: 'near', factor: 0.55 },
] as const

/**
 * 這一關的背景圖組：同一個世界同主題、每關不同圖。
 * x-1 用 <主題>，x-2、x-3 用 <主題>2／<主題>3，BOSS 關（含 w6_final）用 <主題>4；關卡裡的小房間跟著所屬的關。
 */
export function bgSet(level: string, theme: string): string {
  const stage = /^w\d_([123]|boss|final)(?=_|$)/.exec(level)?.[1]
  if (!stage || stage === '1') return theme
  return theme + (stage === '2' || stage === '3' ? stage : '4')
}

export const bgKey = (set: string, layer: string) => `bg-${set}-${layer}`
export const bgPath = (set: string, layer: string) => `art/bg/${set}_${layer}.png`

/** W2 道具：礦車、軌道、勾環（圖是遊戲內尺寸的 4 倍，沒圖時各自用程式補位） */
export const W2_ITEM_ART = {
  cart: { key: 'item-minecart', path: 'art/items/minecart.png' },
  rail: { key: 'item-rail', path: 'art/items/rail.png' },
  ring: { key: 'item-grapple-ring', path: 'art/items/grapple_ring.png' },
} as const
