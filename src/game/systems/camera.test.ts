import { describe, expect, it } from 'vitest'
import { DEFAULT_TUNING as T } from '../entities/playerTuning'
import { FollowCamera, pushWindow } from './camera'

const area = { viewW: 640, viewH: 360, levelW: 2400, levelH: 480 }
const params = { halfW: T.cameraHalfW, halfH: T.cameraHalfH, follow: T.cameraFollow }

describe('鏡頭跟隨', () => {
  it('視窗內不動，推到邊緣才跟', () => {
    expect(pushWindow(100, 130, 40)).toBe(100)
    expect(pushWindow(100, 150, 40)).toBe(110)
    expect(pushWindow(100, 50, 40)).toBe(90)
  })

  it('往右跑到穩定後突然轉身：玩家回跑 80px 以內畫面都不會往回移動', () => {
    const cam = new FollowCamera(area)
    let x = 800
    cam.snap(x, 300)
    for (let i = 0; i < 180; i++) cam.update(1 / 60, (x += T.runSpeed / 60), 300, params)
    const turnX = x
    for (; turnX - x < 80; x -= T.runSpeed / 60) {
      const before = cam.x
      cam.update(1 / 60, x, 300, params)
      expect(cam.x).toBeGreaterThanOrEqual(before)
    }
  })

  it('原地起跳不會帶動畫面', () => {
    const cam = new FollowCamera({ ...area, levelH: 2000 })
    cam.snap(800, 1000)
    cam.update(1 / 60, 800, 1000 - T.cameraHalfH + 1, params)
    expect(cam.y).toBe(1000)
  })

  it('不會拍到關卡外面；60Hz 與 144Hz 追上的距離相同', () => {
    const cam = new FollowCamera(area)
    cam.snap(0, 0)
    expect([cam.x, cam.y]).toEqual([320, 180])
    const room = new FollowCamera({ ...area, levelW: 384, levelH: 224 })
    room.snap(40, 200)
    expect([room.x, room.y]).toEqual([192, 112]) // 比畫面小的房間置中
    const run = (hz: number) => {
      const c = new FollowCamera(area)
      c.snap(800, 240)
      for (let i = 0; i < hz; i++) c.update(0.2 / hz, 1100, 240, params)
      return c.x
    }
    expect(run(60)).toBeCloseTo(run(144), 5)
  })
})
