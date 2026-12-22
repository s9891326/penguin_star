/** W5 雲端鐘塔的純邏輯：齒輪平台的來回位置、時間開關的倒數。不依賴 Phaser，方便測試。 */

/** 齒輪平台的移動速度（px/秒）與兩端停留秒數。 */
export const GEAR_SPEED = 48
export const GEAR_PAUSE = 1.2

/** 時間開關預設開著多久（秒）。 */
export const TIME_SWITCH_SECS = 8

/** 齒輪平台走完一圈（去 + 回，含兩端停留）要幾秒。dist = 單程像素。 */
export function gearCycle(dist: number): number {
  return 2 * (Math.abs(dist) / GEAR_SPEED + GEAR_PAUSE)
}

/** 平台走到單程的幾成（0 = 起點、1 = 終點）。t = 關卡經過的秒數，phase = 錯開秒數。 */
export function gearProgress(t: number, dist: number, phase = 0): number {
  const travel = Math.abs(dist) / GEAR_SPEED
  if (travel === 0) return 0
  const cycle = gearCycle(dist)
  const m = (((t + phase) % cycle) + cycle) % cycle
  if (m < GEAR_PAUSE) return 0
  if (m < GEAR_PAUSE + travel) return (m - GEAR_PAUSE) / travel
  if (m < 2 * GEAR_PAUSE + travel) return 1
  return 1 - (m - 2 * GEAR_PAUSE - travel) / travel
}

/** 時間開關剩餘秒數：踩下去重設為 secs，每幀扣掉 dt，不會小於 0。 */
export function tickTimer(left: number, dt: number): number {
  return Math.max(0, left - dt)
}

/**
 * 時間閘門現在是不是開著：同 id 的開關還有剩餘時間就開；
 * 但門裡有人（blocked）時不會關上，等人離開再關，免得把玩家夾進牆裡。
 */
export function gateOpen(timeLeft: number, wasOpen: boolean, blocked: boolean): boolean {
  if (timeLeft > 0) return true
  return wasOpen && blocked
}
