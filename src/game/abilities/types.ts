import type Phaser from 'phaser'
import type { HatKey } from '../art/penguinParts'
import type { HitTarget } from '../entities/targets'

export type AbilityId = string

/** 能力看得到的玩家（Player 實作它）。 */
export interface AbilityHost {
  readonly scene: Phaser.Scene
  /** 碰撞盒中心（世界座標） */
  readonly x: number
  readonly y: number
  readonly facing: 1 | -1
  readonly isOnFloor: boolean
  targets(): HitTarget[]
  /** 強制水平衝刺 seconds 秒（期間不受重力與一般移動影響） */
  dash(vx: number, seconds: number): void
}

/** 每個「持有中的能力」的執行期狀態，由玩家保管（能力本身是無狀態的資料物件）。 */
export interface AbilityRuntime {
  cooldownLeft: number
  holding: boolean
  holdTime: number
  /** 能力自己用的計時器 / 旗標 */
  data: Record<string, number>
}

export const newRuntime = (): AbilityRuntime => ({
  cooldownLeft: 0,
  holding: false,
  holdTime: 0,
  data: {},
})

/**
 * 能力＝資料 + 幾個掛勾。新增能力只要寫一個檔案並在 registry 註冊，不必改 Player。
 * 流程：按下 action → onActivate；按住期間每幀 onHold；放開 → onRelease 並開始冷卻；update 每幀都會呼叫。
 */
export interface Ability {
  readonly id: AbilityId
  readonly name: string
  readonly hatKey: HatKey
  /** 放開後到下次可再使用的秒數 */
  readonly cooldown: number
  /** 基礎傷害（每次命中） */
  readonly damage: number
  onActivate?(host: AbilityHost, rt: AbilityRuntime): void
  onHold?(host: AbilityHost, rt: AbilityRuntime, dt: number): void
  onRelease?(host: AbilityHost, rt: AbilityRuntime): void
  update?(host: AbilityHost, rt: AbilityRuntime, dt: number): void
}
