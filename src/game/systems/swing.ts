/** 套索盪勾環的鐘擺邏輯（純邏輯，不依賴 Phaser）。角度 angle 從「正下方」算起，往右為正。 */

export interface Point {
  x: number
  y: number
}

export interface Swing {
  anchor: Point
  len: number
  angle: number
  /** 角速度（rad/s） */
  omega: number
}

export interface SwingParams {
  gravity: number
  /** 左右鍵推擺的角加速度（rad/s²） */
  pump: number
  /** 每秒損失的角速度比例 */
  damping: number
  /** 擺幅上限（rad），免得盪到勾環上方 */
  maxAngle: number
  minLen: number
  maxLen: number
}

/** 套索抓得到勾環的範圍：面向方向前方 reachX、上方 reachUp、下方 reachDown（從手的位置算）。 */
export function ringInReach(
  rings: Point[],
  hand: Point,
  facing: 1 | -1,
  reachX: number,
  reachUp: number,
  reachDown: number,
): Point | null {
  let best: Point | null = null
  let bestD = Infinity
  for (const r of rings) {
    const dx = (r.x - hand.x) * facing
    const dy = hand.y - r.y // 正 = 勾環在上方
    if (dx < -8 || dx > reachX || dy > reachUp || dy < -reachDown) continue
    const d = Math.hypot(dx, dy)
    if (d < bestD) {
      best = r
      bestD = d
    }
  }
  return best
}

/** 以目前的位置與速度掛上勾環：繩長就是現在的距離（夾在範圍內），角速度由速度的切線分量決定。 */
export function startSwing(anchor: Point, pos: Point, vel: Point, p: SwingParams): Swing {
  const dx = pos.x - anchor.x
  const dy = pos.y - anchor.y
  const len = Math.min(p.maxLen, Math.max(p.minLen, Math.hypot(dx, dy)))
  // 在勾環上方也要能掛：把角度夾進下半圓
  const angle = Math.max(-p.maxAngle, Math.min(p.maxAngle, Math.atan2(dx, Math.max(dy, 1))))
  const tangent = vel.x * Math.cos(angle) - vel.y * Math.sin(angle)
  return { anchor, len, angle, omega: tangent / len }
}

/** 推進一幀。input = -1 / 0 / +1（左右鍵）。 */
export function stepSwing(s: Swing, dt: number, input: number, p: SwingParams): void {
  const alpha = -(p.gravity / s.len) * Math.sin(s.angle) + input * p.pump
  s.omega += alpha * dt
  s.omega *= Math.max(0, 1 - p.damping * dt)
  s.angle += s.omega * dt
  if (Math.abs(s.angle) > p.maxAngle) {
    s.angle = Math.sign(s.angle) * p.maxAngle
    s.omega = 0
  }
}

/** 玩家中心目前該在的位置。 */
export function swingPosition(s: Swing): Point {
  return { x: s.anchor.x + s.len * Math.sin(s.angle), y: s.anchor.y + s.len * Math.cos(s.angle) }
}

/** 鬆手時的速度（沿著圓弧切線飛出去）。 */
export function swingVelocity(s: Swing): Point {
  const speed = s.len * s.omega
  return { x: speed * Math.cos(s.angle), y: -speed * Math.sin(s.angle) }
}
