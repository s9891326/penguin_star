import type Phaser from 'phaser'
import type { ActionName } from '../art/animations'
import type { HatKey } from '../art/penguinParts'
import type { HitTarget, Interaction } from '../entities/targets'

export type AbilityId = string

/** 玩家射出的彈（軟木塞、炸彈）：直線或拋物線飛行，命中目標、撞牆或時間到就結束。 */
export interface ProjectileSpec {
  x: number
  y: number
  vx: number
  vy: number
  gravity: number
  radius: number
  color: number
  stroke: number
  /** 秒 */
  life: number
  /** 直接命中的傷害（0 = 只觸發 blast） */
  damage: number
  /** 命中時對目標呼叫 interact */
  interact?: Interaction
  /** 命中或結束（撞牆、落地、時間到）時爆炸 */
  blast?: { radius: number; damage: number }
}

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
  /** 這一幀把垂直速度限制在 maxVy 以內：負值 = 至少以這個速度往上升，正值 = 下落速度上限（緩降） */
  limitVy(maxVy: number): void
  /** 這一幀舉起雨傘：擋住從上方來的落石與彈 */
  raiseShield(): void
  /** 射出一顆彈 */
  launch(spec: ProjectileSpec): void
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
  /** 圖鑑說明與操作方式 */
  readonly description: string
  readonly controls: string
  readonly hatKey: HatKey
  /** 變身特效的顏色 */
  readonly color: number
  /** 按下時播的攻擊動作（預設 lasso） */
  readonly anim?: ActionName
  /** 按住期間循環播放的動作（蓄力、旋轉、撐傘） */
  readonly holdAnim?: ActionName
  /** 音效（名稱 = id）：按住期間持續播 */
  readonly loopSfx?: boolean
  /** 音效改在放開時播（蓄力射擊） */
  readonly releaseSfx?: boolean
  /** 放開後到下次可再使用的秒數 */
  readonly cooldown: number
  /** 基礎傷害（每次命中） */
  readonly damage: number
  onActivate?(host: AbilityHost, rt: AbilityRuntime): void
  onHold?(host: AbilityHost, rt: AbilityRuntime, dt: number): void
  /** cancelled = true：不是玩家放開，而是被打斷（受傷、入水、換帽、重生），不該再發動效果 */
  onRelease?(host: AbilityHost, rt: AbilityRuntime, cancelled: boolean): void
  update?(host: AbilityHost, rt: AbilityRuntime, dt: number): void
}
