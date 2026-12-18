/** 劇情執行（純邏輯）：把腳本一路跑到「需要等玩家 / 等時間」的指令為止。 */
import type { ActionName } from '../game/art/animations'
import type { ActorId, StageSide, StoryScript } from './schema'

export interface StageActor {
  character: ActorId
  side: StageSide
  anim: ActionName
}

export interface Stage {
  /** 背景插圖名稱（null = 預設夜空） */
  image: string | null
  actors: StageActor[]
  camera: { x: number; y: number; zoom: number; ms: number }
}

export interface SayLine {
  speaker: 'blue' | 'black' | 'baron' | 'narrator'
  expression?: string
  text: string
}

export type Block = { kind: 'say'; line: SayLine } | { kind: 'wait'; ms: number } | { kind: 'end' }

export interface Cursor {
  /** 下一個要執行的指令編號 */
  index: number
  stage: Stage
}

export interface Step {
  cursor: Cursor
  /** 這一步停在哪裡 */
  block: Block
  /** 這一步途中設定的旗標 */
  flags: string[]
  /** 途中觸發的音效 / 音樂（P13 音訊系統才會真的播放） */
  sounds: { kind: 'sfx' | 'bgm'; name: string }[]
}

export const START: Cursor = {
  index: 0,
  stage: { image: null, actors: [], camera: { x: 0.5, y: 0.5, zoom: 1, ms: 0 } },
}

/** 從 cursor 執行到下一個 say / wait / 結尾。 */
export function advance(script: StoryScript, from: Cursor): Step {
  let { index, stage } = from
  const flags: string[] = []
  const sounds: Step['sounds'] = []
  const withActor = (character: ActorId, patch: Partial<StageActor> | null): StageActor[] => {
    const others = stage.actors.filter((a) => a.character !== character)
    const cur = stage.actors.find((a) => a.character === character)
    if (patch === null) return others
    if (!cur && !patch.side) return stage.actors // 還沒上場就想換動作：忽略
    const next: StageActor = { character, side: 'center', anim: 'idle', ...cur, ...patch }
    return [...others, next]
  }

  while (index < script.commands.length) {
    const c = script.commands[index++]
    const done = (block: Block): Step => ({ cursor: { index, stage }, block, flags, sounds })
    switch (c.type) {
      case 'say':
        return done({
          kind: 'say',
          line: { speaker: c.speaker, expression: c.expression, text: c.text },
        })
      case 'wait':
        return done({ kind: 'wait', ms: c.ms })
      case 'show':
        stage = {
          ...stage,
          actors: withActor(c.character, { side: c.side, anim: c.anim ?? 'idle' }),
        }
        break
      case 'hide':
        stage = { ...stage, actors: withActor(c.character, null) }
        break
      case 'playAnim':
        stage = { ...stage, actors: withActor(c.character, { anim: c.anim }) }
        break
      case 'camera':
        stage = {
          ...stage,
          camera: { x: c.x ?? 0.5, y: c.y ?? 0.5, zoom: c.zoom ?? 1, ms: c.ms ?? 0 },
        }
        break
      case 'image':
        stage = { ...stage, image: c.src ?? null }
        break
      case 'setFlag':
        flags.push(c.flag)
        break
      case 'sfx':
      case 'bgm':
        sounds.push({ kind: c.type, name: c.name })
        break
    }
  }
  return { cursor: { index, stage }, block: { kind: 'end' }, flags, sounds }
}

/** 整段腳本會設定的旗標（跳過劇情時一次補上）。 */
export function allFlags(script: StoryScript): string[] {
  return script.commands.flatMap((c) => (c.type === 'setFlag' ? [c.flag] : []))
}

/** 打字機：經過 elapsedMs 之後顯示幾個字。 */
export function visibleChars(text: string, elapsedMs: number, charsPerSecond = 30): number {
  const n = Math.floor((Math.max(elapsedMs, 0) * charsPerSecond) / 1000)
  return Math.min(n, [...text].length)
}
