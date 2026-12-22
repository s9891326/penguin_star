/** BOSS 與極光碎片的貼圖 key。 */
export const BOSS_TEX = {
  snowBear: 'boss-snowbear',
  snowball: 'boss-snowball',
  rattlesnake: 'boss-rattlesnake',
  tumbleweed: 'boss-tumbleweed',
  owlMagician: 'boss-owlmagician',
  magicOrb: 'boss-magicorb',
  anglerKing: 'boss-anglerking',
  pufferOrb: 'boss-pufferorb',
  mechanicalCuckoo: 'boss-mechanicalcuckoo',
  cogOrb: 'boss-cogorb',
  aurora: 'item-aurora-shard',
  darkBadge: 'item-dark-badge',
  baronTusk: 'boss-barontusk',
  anchor: 'boss-anchor',
  pirate: 'boss-pirate',
  mistSpirit: 'boss-mistspirit',
  fogOrb: 'boss-fogorb',
  tentacle: 'boss-tentacle',
} as const

/**
 * Gemini 版圖（提示詞見 docs/ART_PROMPTS.md §9）：由 LevelScene.preload 載入，尺寸是遊戲內大小乘上 ART_SCALE
 * （寫在 scripts/process_art.py 的 ENEMIES），一張都不能少（art.test.ts 會檢查）。
 */
export const BOSS_ART: [key: string, path: string][] = [
  [BOSS_TEX.snowBear, 'art/enemies/snow_bear.png'],
  [BOSS_TEX.snowball, 'art/enemies/snowball.png'],
  [BOSS_TEX.rattlesnake, 'art/enemies/rattlesnake.png'],
  [BOSS_TEX.tumbleweed, 'art/enemies/tumbleweed.png'],
  [BOSS_TEX.owlMagician, 'art/enemies/owl_magician.png'],
  [BOSS_TEX.magicOrb, 'art/enemies/magic_orb.png'],
  [BOSS_TEX.anglerKing, 'art/enemies/angler_king.png'],
  [BOSS_TEX.pufferOrb, 'art/enemies/puffer_orb.png'],
  [BOSS_TEX.mechanicalCuckoo, 'art/enemies/mechanical_cuckoo.png'],
  [BOSS_TEX.cogOrb, 'art/enemies/cog_orb.png'],
  [BOSS_TEX.aurora, 'art/items/aurora_shard.png'],
  [BOSS_TEX.darkBadge, 'art/items/dark_badge.png'],
  [BOSS_TEX.baronTusk, 'art/enemies/baron_tusk.png'],
  [BOSS_TEX.anchor, 'art/enemies/anchor.png'],
  [BOSS_TEX.pirate, 'art/enemies/pirate.png'],
  [BOSS_TEX.mistSpirit, 'art/enemies/mist_spirit.png'],
  [BOSS_TEX.fogOrb, 'art/enemies/fog_orb.png'],
  [BOSS_TEX.tentacle, 'art/enemies/tentacle.png'],
]
