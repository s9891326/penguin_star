/** 一輪關卡的進度（跨「門」切換地圖時保留；重玩或重新開始才清掉）。純邏輯，不依賴 Phaser。 */

export interface Checkpoint {
  level: string
  /** 腳底中央 */
  x: number
  y: number
}

/** 結算畫面要顯示的資料 */
export interface LevelResultData {
  stars: number
  /** 已收集的警徽碎片編號（1–3） */
  shards: number[]
  /** 秒 */
  time: number
  /** 這一關是 BOSS 關，且拿到了極光碎片 */
  aurora?: boolean
  /** 打倒了隱藏 BOSS：拿到暗星徽章 */
  darkBadge?: boolean
  /** 打倒了最終 BOSS：黑企鵝得救 */
  final?: boolean
  /** 雙人合作過關：不列入最佳時間 */
  coop?: boolean
  /** 計時挑戰：成績寫進排行榜 */
  timeTrial?: boolean
  /** BOSS 連戰：打倒了幾隻（打完或命用完時結算） */
  rush?: number
  /** 從進關到過關沒扣過血、也沒掉過命 */
  flawless?: boolean
}

/** 關卡中途的劇情：播完接 next 地圖；null = 接流星射擊戰 */
export interface InterludeData {
  story: string
  next: string | null
}

export interface LevelRun {
  /** 這一輪從哪張地圖開始（重新開始時回到這裡） */
  entryLevel: string
  /** 同機雙人合作 */
  coop: boolean
  /** 計時挑戰：死亡演出也計時、略過中途劇情 */
  timeTrial: boolean
  /** BOSS 連戰打到第幾場（RUSH_FIGHTS 的索引）；null = 不是連戰 */
  rush: number | null
  /** 已收走的收集品鍵（LevelItem.key） */
  collected: Set<string>
  checkpoint: Checkpoint | null
  stars: number
  elapsed: number
  /** 這一輪扣過血或掉過命（成就用） */
  hurt: boolean
}

export const run: LevelRun = {
  entryLevel: 'test',
  coop: false,
  timeTrial: false,
  rush: null,
  collected: new Set(),
  checkpoint: null,
  stars: 0,
  elapsed: 0,
  hurt: false,
}

export function resetRun(entryLevel: string, coop = false, timeTrial = false, rush = false) {
  run.entryLevel = entryLevel
  run.coop = coop
  run.timeTrial = timeTrial
  run.rush = rush ? 0 : null
  run.collected.clear()
  run.checkpoint = null
  run.stars = 0
  run.elapsed = 0
  run.hurt = false
}

/** 死亡後的重生點：同一張地圖有檢查點就用檢查點，否則回到進入這張地圖的出生點。 */
export function respawnPoint(
  checkpoint: Checkpoint | null,
  level: string,
  entry: { x: number; y: number },
): { x: number; y: number } {
  return checkpoint && checkpoint.level === level ? checkpoint : entry
}

/** 秒 → 「m:ss.cc」 */
export function formatTime(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds * 100))
  const cs = total % 100
  const s = Math.floor(total / 100) % 60
  const m = Math.floor(total / 6000)
  return `${m}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`
}
