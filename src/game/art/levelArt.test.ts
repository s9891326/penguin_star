import { describe, expect, it } from 'vitest'
import { BG_LAYERS, bgPath, bgSet } from './levelArt'

describe('每關的背景圖組', () => {
  it('同一個世界的 4 關各用一組，關卡裡的房間跟著所屬的關', () => {
    expect(['w1_1', 'w1_2', 'w1_3', 'w1_boss'].map((l) => bgSet(l, 'snow'))).toEqual([
      'snow',
      'snow2',
      'snow3',
      'snow4',
    ])
    expect(bgSet('w1_2_boss', 'snow')).toBe('snow2')
    expect(bgSet('w3_1_canopy', 'forest')).toBe('forest')
    expect(bgSet('w6_final', 'fortress')).toBe('fortress4')
    expect(bgSet('test', 'snow')).toBe('snow')
  })

  it('每一組的三層圖都有檔案', () => {
    const files = new Set(
      Object.keys(import.meta.glob('/public/art/bg/*.png')).map((f) => f.replace('/public/', '')),
    )
    const themes = ['snow', 'desert', 'forest', 'reef', 'tower', 'fortress', 'shadow']
    const missing = themes
      .flatMap((t, i) => ['1', '2', '3', 'boss'].map((s) => bgSet(`w${i + 1}_${s}`, t)))
      .flatMap((set) => BG_LAYERS.map(({ name }) => bgPath(set, name)))
      .filter((path) => !files.has(path))
    expect(missing).toEqual([])
  })
})
