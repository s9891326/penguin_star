/** 鏡頭跟隨（純邏輯，不依賴 Phaser）。座標都是畫面中心。 */

export interface CameraParams {
  /** 跟隨視窗的半寬 / 半高：玩家在視窗裡怎麼轉身、小跳，畫面都不動 */
  halfW: number
  halfH: number
  /** 追上目標的速度（每秒，越大越緊） */
  follow: number
}

export interface CameraArea {
  viewW: number
  viewH: number
  levelW: number
  levelH: number
}

/** 玩家推到視窗邊緣時，中心要移到哪裡才剛好讓玩家貼著邊；在視窗內就不動。 */
export function pushWindow(center: number, target: number, half: number): number {
  return Math.min(Math.max(center, target - half), target + half)
}

/** 不讓畫面超出關卡；關卡比畫面小（隱藏房間）就置中。 */
const clampCenter = (v: number, view: number, level: number) =>
  level <= view ? level / 2 : Math.max(view / 2, Math.min(level - view / 2, v))

export class FollowCamera {
  x = 0
  y = 0
  private readonly area: CameraArea

  constructor(area: CameraArea) {
    this.area = area
  }

  /** 直接跳到目標（進場、重生）。 */
  snap(x: number, y: number) {
    this.x = clampCenter(x, this.area.viewW, this.area.levelW)
    this.y = clampCenter(y, this.area.viewH, this.area.levelH)
  }

  update(dt: number, x: number, y: number, p: CameraParams) {
    const k = 1 - Math.exp(-p.follow * dt) // 和畫面更新率無關
    this.snap(
      this.x + (pushWindow(this.x, x, p.halfW) - this.x) * k,
      this.y + (pushWindow(this.y, y, p.halfH) - this.y) * k,
    )
  }
}
