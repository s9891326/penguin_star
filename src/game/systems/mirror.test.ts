import { describe, expect, it } from 'vitest'
import { emptyRaw } from './commandState'
import type { Command } from './commandState'
import { MirrorKeys } from './mirror'

const press = (keys: MirrorKeys, held: Command[], mirrored: boolean, tapped: Command[] = []) => {
  const raw = emptyRaw()
  for (const c of held) raw[c] = true
  const taps = new Set(tapped)
  keys.apply(raw, taps, mirrored)
  return { left: raw.left, right: raw.right, taps: [...taps] }
}

describe('反轉區的左右鍵', () => {
  it('區外照常、區內新按下的左右對調', () => {
    expect(press(new MirrorKeys(), ['right'], false)).toMatchObject({ left: false, right: true })
    expect(press(new MirrorKeys(), ['right'], true)).toMatchObject({ left: true, right: false })
    expect(press(new MirrorKeys(), ['left'], true)).toMatchObject({ left: false, right: true })
  })

  it('按住走進、走出都維持原方向；放開再按才改變', () => {
    const k = new MirrorKeys()
    press(k, ['right'], false)
    expect(press(k, ['right'], true).right).toBe(true)
    press(k, [], true)
    expect(press(k, ['right'], true).left).toBe(true)
    expect(press(k, ['right'], false).left).toBe(true)
    press(k, [], false)
    expect(press(k, ['right'], false).right).toBe(true)
  })

  it('兩幀之間快速點一下也會對調，其他按鍵不受影響', () => {
    expect(press(new MirrorKeys(), [], true, ['right', 'jump']).taps.sort()).toEqual([
      'jump',
      'left',
    ])
  })
})
