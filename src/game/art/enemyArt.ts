/** 敵人與收集品的貼圖 key。 */
export const ENEMY_TEX = {
  seal: 'enemy-seal',
  jumpFish: 'enemy-jumpfish',
  fireChick: 'enemy-firechick',
  snowSprite: 'enemy-snowsprite',
  // P9：能力來源敵人（提示詞見 docs/ART_PROMPTS.md §11）
  electricEel: 'enemy-electriceel',
  cactusGunner: 'enemy-cactusgunner',
  whirlBat: 'enemy-whirlbat',
  beaverForeman: 'enemy-beaverforeman',
  bombCrab: 'enemy-bombcrab',
  umbrellaJelly: 'enemy-umbrellajelly',
  // P10：W2 新敵人（提示詞見 docs/ART_PROMPTS.md §13）
  vulture: 'enemy-vulture',
  // P10：W3 新敵人（提示詞見 docs/ART_PROMPTS.md §15）
  spikyCaterpillar: 'enemy-spikycaterpillar',
  // P10：W4 新敵人（提示詞見 docs/ART_PROMPTS.md §17）
  spikyUrchin: 'enemy-spikyurchin',
  // P10：W5 新敵人（提示詞見 docs/ART_PROMPTS.md §19）
  clockGull: 'enemy-clockgull',
  gearSoldier: 'enemy-gearsoldier',
} as const
export const ITEM_TEX = { star: 'item-star', fish: 'item-fish' } as const

/**
 * Gemini 版圖（提示詞見 docs/ART_PROMPTS.md §8）：由 LevelScene.preload 載入，尺寸是遊戲內大小乘上 ART_SCALE
 * （寫在 scripts/process_art.py 的 ENEMIES），一張都不能少（art.test.ts 會檢查）。
 */
export const ENEMY_ART: [key: string, path: string][] = [
  [ENEMY_TEX.seal, 'art/enemies/seal.png'],
  [ENEMY_TEX.jumpFish, 'art/enemies/jumpfish.png'],
  [ENEMY_TEX.fireChick, 'art/enemies/firechick.png'],
  [ENEMY_TEX.snowSprite, 'art/enemies/snowsprite.png'],
  [ENEMY_TEX.electricEel, 'art/enemies/electriceel.png'],
  [ENEMY_TEX.cactusGunner, 'art/enemies/cactusgunner.png'],
  [ENEMY_TEX.whirlBat, 'art/enemies/whirlbat.png'],
  [ENEMY_TEX.beaverForeman, 'art/enemies/beaverforeman.png'],
  [ENEMY_TEX.bombCrab, 'art/enemies/bombcrab.png'],
  [ENEMY_TEX.umbrellaJelly, 'art/enemies/umbrellajelly.png'],
  [ENEMY_TEX.vulture, 'art/enemies/vulture.png'],
  [ENEMY_TEX.spikyCaterpillar, 'art/enemies/spikycaterpillar.png'],
  [ENEMY_TEX.spikyUrchin, 'art/enemies/spikyurchin.png'],
  [ENEMY_TEX.clockGull, 'art/enemies/clockgull.png'],
  [ENEMY_TEX.gearSoldier, 'art/enemies/gearsoldier.png'],
  [ITEM_TEX.star, 'art/items/star.png'],
  [ITEM_TEX.fish, 'art/items/fish.png'],
]
