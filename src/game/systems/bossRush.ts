/** BOSS 連戰：W1–W6 的 BOSS 連續打，規則見 GAME_DESIGN §4.10。純資料，不依賴 Phaser。 */

/** appStore.levelId 與排行榜用的編號（不是世界地圖上的節點） */
export const BOSS_RUSH_ID = 'boss-rush'

/** 對戰順序（地圖檔名）；null = 流星射擊戰，它有自己的場景 */
export const RUSH_FIGHTS: readonly (string | null)[] = [
  'w1_boss',
  'w2_boss',
  'w3_boss',
  'w4_boss',
  'w5_boss',
  'w6_boss',
  'w6_final',
  null,
]

/** 每打贏一場補幾格血 */
export const RUSH_HEAL = 2
