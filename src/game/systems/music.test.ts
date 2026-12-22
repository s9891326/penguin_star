import { describe, expect, it } from 'vitest'
import { levelTrack, TRACKS } from './music'

/** 只拿檔名清單，不載入內容 */
const files = import.meta.glob('/public/audio/bgm/*.ogg', { query: '?url' })

describe('BGM', () => {
  it('每首曲目的檔案都在', () => {
    for (const file of Object.values(TRACKS))
      expect(Object.keys(files)).toContain(`/public/audio/bgm/${file}.ogg`)
  })

  it('依世界與 BOSS 房選曲', () => {
    expect(levelTrack('w2_1', false)).toBe('desert')
    expect(levelTrack('w6_3', false)).toBe('fortress')
    expect(levelTrack('w7_1', false)).toBe('final')
    expect(levelTrack('w1_boss', true)).toBe('boss')
    expect(levelTrack('test', false)).toBe('snow')
  })
})
