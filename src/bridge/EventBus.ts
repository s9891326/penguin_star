import Phaser from 'phaser'

/** React <-> Phaser 事件匯流排（單例） */
export const EventBus = new Phaser.Events.EventEmitter()

export const Events = {
  /** React -> Phaser：要求 BootScene 改變文字顏色 */
  ChangeColor: 'change-color',
  /** Phaser -> React：BootScene 已收到並處理 */
  ColorChanged: 'color-changed',
  /** Phaser -> React：關卡暫停 / 繼續了（參數 paused: boolean） */
  PauseChanged: 'pause-changed',
  /** React -> Phaser：繼續遊戲 */
  ResumeRequest: 'resume-request',
  /** React -> Phaser：重新開始這一關 */
  RestartRequest: 'restart-request',
  /** Phaser -> React：踩到終點，播完 victory 後送出結算資料（LevelResultData） */
  LevelComplete: 'level-complete',
  /** React（?dev=abilities）-> Phaser：直接換上某個能力（參數 abilityId: string | null） */
  GiveAbility: 'give-ability',
  /** Phaser -> React：關卡中途的劇情（參數 Interlude），場景暫停等它播完 */
  Interlude: 'interlude',
  /** React -> Phaser：劇情播完了（參數同 Interlude） */
  InterludeDone: 'interlude-done',
  /** LevelScene → UI：關卡素材載入進度 0~1；null = 可以玩了 */
  LevelLoading: 'level-loading',
} as const
