import { describe, expect, it } from 'vitest'
import { COOP_KEYS, coopFocus, coopPad, edgeBlock, offView } from './coop'

describe('雙人合作', () => {
  it('兩人的按鍵不重複', () => {
    const all = [...Object.values(COOP_KEYS[0]), ...Object.values(COOP_KEYS[1])].flat()
    expect(new Set(all).size).toBe(all.length)
  })

  it('手把：一支給 2P，兩支各用一支', () => {
    expect([coopPad(0, 0), coopPad(1, 0)]).toEqual([null, null])
    expect([coopPad(0, 1), coopPad(1, 1)]).toEqual([null, 0])
    expect([coopPad(0, 2), coopPad(1, 2)]).toEqual([0, 1])
  })

  it('鏡頭看兩人中點；上下差太多時上面那位一定在畫面裡', () => {
    expect(coopFocus({ x: 100, y: 300 }, { x: 300, y: 200 }, 360)).toEqual({ x: 200, y: 250 })
    const focus = coopFocus({ x: 0, y: 900 }, { x: 0, y: 100 }, 360)
    expect(offView({ x: 0, y: 100 }, focus, 640, 360)).toBe(false)
    expect(offView({ x: 0, y: 900 }, focus, 640, 360)).toBe(true)
  })

  it('畫面邊緣只擋往外走，不把人往內推', () => {
    // 畫面 680~1320
    expect(edgeBlock(1300, 1310, 1000, 640, 2000)).toBe(1306)
    expect(edgeBlock(700, 690, 1000, 640, 2000)).toBe(694)
    expect(edgeBlock(1000, 1003, 1000, 640, 2000)).toBe(1003)
    // 已經在外面：不能再往外，但可以往回走
    expect(edgeBlock(1340, 1345, 1000, 640, 2000)).toBe(1340)
    expect(edgeBlock(1340, 1335, 1000, 640, 2000)).toBe(1335)
    expect(edgeBlock(660, 655, 1000, 640, 2000)).toBe(660)
    expect(edgeBlock(660, 665, 1000, 640, 2000)).toBe(665)
  })

  it('畫面邊緣就是關卡邊緣時不擋', () => {
    expect(edgeBlock(12, 9, 320, 640, 2000)).toBe(9)
    expect(edgeBlock(1990, 1995, 1680, 640, 2000)).toBe(1995)
  })
})
