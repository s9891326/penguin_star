import { describe, expect, it } from 'vitest'
import { imageFile, pendingStory, replayableStories, SCRIPTS, seenFlag } from './index'
import { advance, allFlags, START, visibleChars } from './runner'
import type { Block, Cursor } from './runner'
import { validateScript } from './schema'
import type { StoryScript } from './schema'

const slot = (levels: string[] = [], seen: string[] = []) => ({
  levels: Object.fromEntries(levels.map((l) => [l, {}])),
  flags: Object.fromEntries(seen.map((s) => [seenFlag(s), true])),
})

describe('劇本驗證', () => {
  it('內建劇本全部通過驗證，且都能跑到結尾', () => {
    expect(SCRIPTS.map((s) => s.id)).toEqual([
      'prequel',
      'prologue',
      'w1_clear',
      'w2_clear',
      'w3_clear',
      'w4_clear',
      'w5_clear',
      'w6_baron',
      'w6_ride',
      'ending',
      'w7_open',
      'w7_clear',
      'black_w1',
      'black_w4',
      'black_w6',
    ])
    for (const script of SCRIPTS) {
      let cursor: Cursor = START
      let block: Block
      let guard = 0
      do {
        const step = advance(script, cursor)
        cursor = step.cursor
        block = step.block
      } while (block.kind !== 'end' && ++guard < 1000)
      expect(block.kind).toBe('end')
    }
  })

  it('劇本用到的背景插圖都有檔案', () => {
    const files = Object.keys(import.meta.glob('/public/art/story/*.{png,webp}'))
    const used = SCRIPTS.flatMap((s) => s.commands).flatMap((c) =>
      c.type === 'image' && c.src ? [`/public/art/story/${imageFile(c.src)}`] : [],
    )
    expect(used.filter((f) => !files.includes(f))).toEqual([])
  })

  it('劇本用到的頭像都有檔案', () => {
    const files = Object.keys(import.meta.glob('/public/art/portraits/*.png'))
    const used = SCRIPTS.flatMap((s) => s.commands).flatMap((c) =>
      c.type === 'say' && c.speaker !== 'narrator'
        ? [`/public/art/portraits/${c.speaker}_${c.expression ?? 'normal'}.png`]
        : [],
    )
    expect(used.filter((f) => !files.includes(f))).toEqual([])
  })

  it.each([
    [{ type: 'say', speaker: 'blue', expression: 'angry', text: 'x' }, '沒有表情'],
    [{ type: 'say', speaker: 'nobody', text: 'x' }, '未知的說話者'],
    [{ type: 'show', character: 'baron', side: 'left' }, '不能上舞台'],
    [{ type: 'show', character: 'blue', side: 'top' }, 'side'],
    [{ type: 'playAnim', character: 'blue', anim: 'moonwalk' }, '未知的動作'],
    [{ type: 'wait', ms: -1 }, 'ms'],
    [{ type: 'camera', zoom: 0 }, 'zoom'],
    [{ type: 'dance' }, '未知的指令類型'],
  ])('壞指令 %j 會指名錯誤', (command, message) => {
    expect(() => validateScript({ id: 't', commands: [command] })).toThrow(message)
  })

  it('缺 id 或 commands 會丟錯', () => {
    expect(() => validateScript({ commands: [] })).toThrow('id')
    expect(() => validateScript({ id: 't' })).toThrow('commands')
  })
})

describe('劇情執行', () => {
  const script: StoryScript = validateScript({
    id: 't',
    commands: [
      { type: 'image', src: 'a' },
      { type: 'show', character: 'blue', side: 'left' },
      { type: 'setFlag', flag: 'f1' },
      { type: 'sfx', name: 'ding' },
      { type: 'say', speaker: 'blue', text: '嗨' },
      { type: 'playAnim', character: 'blue', anim: 'cheer' },
      { type: 'show', character: 'black', side: 'right' },
      { type: 'camera', zoom: 2, ms: 500 },
      { type: 'wait', ms: 300 },
      { type: 'hide', character: 'blue' },
      { type: 'setFlag', flag: 'f2' },
    ],
  })

  it('跑到第一個 say 就停，途中的狀態與旗標都處理好', () => {
    const s = advance(script, START)
    expect(s.block).toEqual({
      kind: 'say',
      line: { speaker: 'blue', expression: undefined, text: '嗨' },
    })
    expect(s.flags).toEqual(['f1'])
    expect(s.sounds).toEqual([{ kind: 'sfx', name: 'ding' }])
    expect(s.cursor.stage.image).toBe('a')
    expect(s.cursor.stage.actors).toEqual([{ character: 'blue', side: 'left', anim: 'idle' }])
  })

  it('接著往下：換動作、第二個角色、鏡頭，停在 wait', () => {
    const s = advance(script, advance(script, START).cursor)
    expect(s.block).toEqual({ kind: 'wait', ms: 300 })
    expect(s.cursor.stage.actors.find((a) => a.character === 'blue')?.anim).toBe('cheer')
    expect(s.cursor.stage.actors).toHaveLength(2)
    expect(s.cursor.stage.camera).toEqual({ x: 0.5, y: 0.5, zoom: 2, ms: 500 })
  })

  it('最後 hide 角色、設旗標、結束', () => {
    let s = advance(script, START)
    s = advance(script, s.cursor)
    s = advance(script, s.cursor)
    expect(s.block.kind).toBe('end')
    expect(s.flags).toEqual(['f2'])
    expect(s.cursor.stage.actors.map((a) => a.character)).toEqual(['black'])
  })

  it('allFlags 收集整段的旗標（跳過時用）', () => {
    expect(allFlags(script)).toEqual(['f1', 'f2'])
  })

  it('還沒上場的角色不能 playAnim', () => {
    const s = validateScript({
      id: 't',
      commands: [{ type: 'playAnim', character: 'blue', anim: 'cheer' }],
    })
    expect(advance(s, START).cursor.stage.actors).toEqual([])
  })
})

describe('打字機', () => {
  it('依時間顯示字數，不超過全文，負時間當 0', () => {
    expect(visibleChars('你好嗎', 0)).toBe(0)
    expect(visibleChars('你好嗎', 34)).toBe(1)
    expect(visibleChars('你好嗎', 1000)).toBe(3)
    expect(visibleChars('你好嗎', -50)).toBe(0)
  })
})

describe('劇情觸發', () => {
  it('新遊戲先播前傳、再播序章，播過就不再播', () => {
    expect(pendingStory(slot())).toBe('prequel')
    expect(pendingStory(slot([], ['prequel']))).toBe('prologue')
    expect(pendingStory(slot([], ['prequel', 'prologue']))).toBeNull()
    // 前傳推出前的舊存檔：補播前傳
    expect(pendingStory(slot(['w1-1'], ['prologue']))).toBe('prequel')
    expect(pendingStory(null)).toBeNull()
  })

  it('打倒世界 BOSS 後播該世界的通關劇情，看過就不再播', () => {
    expect(pendingStory(slot(['w1-1', 'w1-boss'], ['prequel', 'prologue']))).toBe('w1_clear')
    expect(pendingStory(slot(['w1-boss'], ['prequel', 'prologue', 'w1_clear']))).toBeNull()
    expect(pendingStory(slot(['w1-boss', 'w2-boss'], ['prequel', 'prologue', 'w1_clear']))).toBe(
      'w2_clear',
    )
  })

  it('打倒最終 BOSS 後播結局，看過就不再播', () => {
    expect(pendingStory(slot(['w6-boss'], ['prequel', 'prologue']))).toBe('ending')
    expect(pendingStory(slot(['w6-boss'], ['prequel', 'prologue', 'ending']))).toBeNull()
  })

  it('隱藏世界：結局之後、開放了才播開場；打倒暗影藍企鵝播通關劇情', () => {
    expect(pendingStory(slot(['w6-boss'], ['prequel', 'prologue']), true)).toBe('ending')
    const seen = ['prequel', 'prologue', 'ending']
    expect(pendingStory(slot(['w6-boss'], seen), true)).toBe('w7_open')
    const done = slot(['w6-boss', 'w7-boss'], [...seen, 'w7_open'])
    expect(pendingStory(done, true)).toBe('w7_clear')
  })

  it('只列出看過的劇情，依劇本順序', () => {
    expect(replayableStories(slot([], ['w2_clear', 'prologue']))).toEqual(['prologue', 'w2_clear'])
  })
})
