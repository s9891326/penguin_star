/** 玩家手感數值集中於此（單位：像素、秒；速度 px/s，加速度 px/s²）。?dev=tuning 面板可即時修改。 */

export const DEFAULT_TUNING = {
  // 水平移動
  walkSpeed: 110,
  runSpeed: 170,
  runAfter: 0.4,
  groundAccel: 900,
  groundDecel: 1200,
  airAccel: 650,
  airDecel: 250,
  // 跳躍
  jumpVelocity: 330,
  jumpCut: 0.45,
  gravity: 900,
  maxFall: 400,
  coyoteTime: 0.1,
  jumpBuffer: 0.1,
  dropTime: 0.2,
  // 拍翅
  flapMax: 5,
  flapVelocity: 190,
  flapAnimTime: 0.22,
  // 滑行
  slideMinSpeed: 140,
  slideSpeed: 230,
  slideDecel: 380,
  slideEndSpeed: 50,
  // 冰面
  iceAccel: 220,
  iceDecel: 90,
  iceSlideBoost: 1.3,
  iceSlideDecel: 110,
  // 游泳
  swimSpeed: 130,
  swimUp: 110,
  swimDown: 110,
  swimSink: 30,
  swimAccel: 600,
  swimExitHop: 240,
  // 受傷
  hurtTime: 0.5,
  knockbackX: 120,
  knockbackY: 200,
  // 套索與帽子
  lassoRange: 48,
  lassoOutSpeed: 420,
  lassoPullSpeed: 300,
  lassoBackSpeed: 520,
  // 套索盪勾環（W2）
  ringReachX: 72,
  ringReachUp: 96,
  ringReachDown: 12,
  swingPump: 3.2,
  swingDamping: 0.15,
  swingMaxAngle: 1.35,
  swingMinLen: 28,
  swingMaxLen: 80,
  swingReleaseHop: 40,
  hatFullSpeedMul: 0.75,
  hatFullFlapMax: 2,
  starSpeed: 280,
  starDamage: 2,
  hatLostTime: 8,
  // 地形貼合與攝影機
  snapDown: 5,
  lookAhead: 48,
  cameraLerpX: 0.12,
  cameraLerpY: 0.1,
  deadzoneW: 24,
  deadzoneH: 90,
}

export type TuningKey = keyof typeof DEFAULT_TUNING

/** 目前生效的數值（可變物件，Player 每幀讀取）。 */
export const tuning: Record<TuningKey, number> = { ...DEFAULT_TUNING }

export function setTuning(key: TuningKey, value: number) {
  tuning[key] = value
}

export function resetTuning() {
  Object.assign(tuning, DEFAULT_TUNING)
}

export interface TuningField {
  key: TuningKey
  label: string
  min: number
  max: number
  step: number
}

const f = (key: TuningKey, label: string, min: number, max: number, step: number): TuningField => ({
  key,
  label,
  min,
  max,
  step,
})

/** 面板分組與滑桿範圍。 */
export const TUNING_GROUPS: { title: string; fields: TuningField[] }[] = [
  {
    title: '移動',
    fields: [
      f('walkSpeed', '走速', 40, 200, 5),
      f('runSpeed', '跑速', 80, 300, 5),
      f('runAfter', '進入跑步(秒)', 0, 1.5, 0.05),
      f('groundAccel', '地面加速', 200, 3000, 50),
      f('groundDecel', '地面減速', 200, 3000, 50),
      f('airAccel', '空中加速', 100, 2000, 50),
      f('airDecel', '空中減速', 0, 1500, 50),
    ],
  },
  {
    title: '跳躍',
    fields: [
      f('jumpVelocity', '起跳速度', 150, 600, 5),
      f('jumpCut', '放開截斷比', 0.1, 1, 0.05),
      f('gravity', '重力', 300, 2000, 50),
      f('maxFall', '最大下墜速', 150, 600, 10),
      f('coyoteTime', 'Coyote(秒)', 0, 0.3, 0.01),
      f('jumpBuffer', '跳躍緩衝(秒)', 0, 0.3, 0.01),
      f('dropTime', '穿平台(秒)', 0.1, 0.5, 0.01),
    ],
  },
  {
    title: '拍翅',
    fields: [
      f('flapMax', '次數上限', 0, 10, 1),
      f('flapVelocity', '拍翅速度', 80, 400, 5),
      f('flapAnimTime', '動畫時間(秒)', 0.1, 0.5, 0.01),
    ],
  },
  {
    title: '滑行',
    fields: [
      f('slideMinSpeed', '觸發最低速', 60, 200, 5),
      f('slideSpeed', '滑行初速', 100, 400, 5),
      f('slideDecel', '滑行減速', 100, 1000, 10),
      f('slideEndSpeed', '結束速度', 10, 100, 5),
    ],
  },
  {
    title: '冰面',
    fields: [
      f('iceAccel', '冰上加速', 50, 900, 10),
      f('iceDecel', '冰上減速', 10, 600, 10),
      f('iceSlideBoost', '滑行初速倍率', 1, 2, 0.05),
      f('iceSlideDecel', '冰上滑行減速', 10, 400, 5),
    ],
  },
  {
    title: '游泳',
    fields: [
      f('swimSpeed', '水平速', 40, 250, 5),
      f('swimUp', '上浮速', 40, 250, 5),
      f('swimDown', '下潛速', 40, 250, 5),
      f('swimSink', '自然下沉', 0, 100, 5),
      f('swimAccel', '水中加速', 100, 1500, 50),
      f('swimExitHop', '出水躍起', 0, 400, 10),
    ],
  },
  {
    title: '受傷',
    fields: [
      f('hurtTime', '硬直(秒)', 0.1, 1, 0.05),
      f('knockbackX', '擊退水平', 0, 300, 10),
      f('knockbackY', '擊退垂直', 0, 400, 10),
    ],
  },
  {
    title: '套索盪勾環（W2）',
    fields: [
      f('ringReachX', '勾環水平射程(px)', 24, 140, 4),
      f('ringReachUp', '勾環上方射程(px)', 24, 160, 4),
      f('ringReachDown', '勾環下方射程(px)', 0, 60, 2),
      f('swingPump', '推擺力道', 0, 8, 0.2),
      f('swingDamping', '擺動阻尼', 0, 1, 0.05),
      f('swingMaxAngle', '最大擺角(rad)', 0.5, 1.5, 0.05),
      f('swingMinLen', '最短繩長(px)', 16, 60, 2),
      f('swingMaxLen', '最長繩長(px)', 40, 140, 4),
      f('swingReleaseHop', '鬆手跳加成', 0, 200, 5),
    ],
  },
  {
    title: '套索與帽子',
    fields: [
      f('lassoRange', '套索射程(px)', 16, 120, 4),
      f('lassoOutSpeed', '甩出速度', 100, 900, 10),
      f('lassoPullSpeed', '拉回速度(抓到)', 100, 900, 10),
      f('lassoBackSpeed', '收回速度(落空)', 100, 900, 10),
      f('hatFullSpeedMul', '鼓帽移速倍率', 0.3, 1, 0.05),
      f('hatFullFlapMax', '鼓帽拍翅上限', 0, 5, 1),
      f('starSpeed', '星星速度', 100, 600, 10),
      f('starDamage', '星星傷害', 1, 5, 1),
      f('hatLostTime', '彈飛帽可撿(秒)', 2, 20, 1),
    ],
  },
  {
    title: '貼地與攝影機',
    fields: [
      f('snapDown', '下坡貼地(px)', 0, 12, 1),
      f('lookAhead', '前方預看(px)', 0, 120, 4),
      f('cameraLerpX', '水平跟隨', 0.02, 1, 0.01),
      f('cameraLerpY', '垂直跟隨', 0.02, 1, 0.01),
      f('deadzoneW', '死區寬', 0, 200, 4),
      f('deadzoneH', '垂直死區高', 0, 240, 4),
    ],
  },
]

/** 單次跳躍的最大高度（不計拍翅）。 */
export const jumpApexHeight = (t: Pick<typeof tuning, 'jumpVelocity' | 'gravity'>) =>
  (t.jumpVelocity * t.jumpVelocity) / (2 * t.gravity)
