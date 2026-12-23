/** 劇情腳本格式（純型別 + 驗證，不依賴 Phaser / React）。腳本放在 src/story/scripts/*.json。 */
import { ACTION_NAMES } from '../game/art/animations'
import type { ActionName } from '../game/art/animations'

/** 對話的說話者：narrator = 旁白（沒有頭像與名字） */
export const SPEAKERS = ['blue', 'black', 'baron', 'spirit', 'shadow', 'narrator'] as const
export type SpeakerId = (typeof SPEAKERS)[number]

/** 能出現在舞台上（會動的企鵝）的角色 */
export const ACTORS = ['blue', 'black'] as const
export type ActorId = (typeof ACTORS)[number]

/** 頭像表情；每張對應 public/art/portraits/<角色>_<表情>.png（提示詞見 docs/ART_PROMPTS.md） */
export const EXPRESSIONS: Record<Exclude<SpeakerId, 'narrator'>, readonly string[]> = {
  blue: ['normal', 'happy', 'surprised', 'worried', 'idea', 'young', 'young_brave', 'young_smile'],
  black: ['normal', 'serious', 'surprised', 'happy', 'young', 'young_brave'],
  baron: ['normal', 'laugh'],
  spirit: ['normal'],
  shadow: ['normal'],
}

export const SPEAKER_NAMES: Record<SpeakerId, string> = {
  blue: '藍企鵝',
  black: '黑企鵝',
  baron: '海象男爵',
  spirit: '暗霧星靈',
  shadow: '暗影藍企鵝',
  narrator: '',
}

export type StageSide = 'left' | 'center' | 'right'
const SIDES: readonly StageSide[] = ['left', 'center', 'right']

export type StoryCommand =
  | { type: 'say'; speaker: SpeakerId; expression?: string; text: string }
  | { type: 'show'; character: ActorId; side: StageSide; anim?: ActionName }
  | { type: 'hide'; character: ActorId }
  | { type: 'playAnim'; character: ActorId; anim: ActionName }
  /** 鏡頭：焦點 x / y（0–1，預設 0.5）、倍率 zoom（預設 1）、ms = 推移時間 */
  | { type: 'camera'; x?: number; y?: number; zoom?: number; ms?: number }
  | { type: 'wait'; ms: number }
  /** 背景插圖（public/art/story/<名稱>，沒寫副檔名 = .png）；省略 = 回到預設夜空 */
  | { type: 'image'; src?: string }
  | { type: 'setFlag'; flag: string }
  | { type: 'sfx'; name: string }
  | { type: 'bgm'; name: string }

export interface StoryScript {
  id: string
  commands: StoryCommand[]
}

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object'
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const isStr = (v: unknown): v is string => typeof v === 'string' && v.length > 0

/** 驗證單一指令；錯誤會指出第幾個指令與原因。 */
function checkCommand(c: unknown, at: string): StoryCommand {
  if (!isObject(c)) throw new Error(`${at}：指令必須是物件`)
  const bad = (why: string): never => {
    throw new Error(`${at}（${String(c.type)}）：${why}`)
  }
  const anim = (v: unknown) => {
    if (!(ACTION_NAMES as readonly string[]).includes(v as string)) bad(`未知的動作 ${String(v)}`)
  }
  const actor = (v: unknown) => {
    if (!(ACTORS as readonly string[]).includes(v as string)) bad(`${String(v)} 不能上舞台`)
  }
  const optNum = (k: string) => {
    if (c[k] !== undefined && !isNum(c[k])) bad(`${k} 必須是數字`)
  }

  switch (c.type) {
    case 'say': {
      if (!(SPEAKERS as readonly string[]).includes(c.speaker as string))
        bad(`未知的說話者 ${String(c.speaker)}`)
      if (!isStr(c.text)) bad('缺少 text')
      if (c.expression !== undefined) {
        const list = EXPRESSIONS[c.speaker as keyof typeof EXPRESSIONS] ?? []
        if (!list.includes(c.expression as string))
          bad(`${String(c.speaker)} 沒有表情 ${String(c.expression)}`)
      }
      break
    }
    case 'show':
      actor(c.character)
      if (!SIDES.includes(c.side as StageSide)) bad('side 必須是 left / center / right')
      if (c.anim !== undefined) anim(c.anim)
      break
    case 'hide':
      actor(c.character)
      break
    case 'playAnim':
      actor(c.character)
      anim(c.anim)
      break
    case 'camera':
      optNum('x')
      optNum('y')
      optNum('zoom')
      optNum('ms')
      if (isNum(c.zoom) && c.zoom <= 0) bad('zoom 必須大於 0')
      break
    case 'wait':
      if (!isNum(c.ms) || c.ms < 0) bad('ms 必須是 0 以上的數字')
      break
    case 'image':
      if (c.src !== undefined && !isStr(c.src)) bad('src 必須是字串')
      break
    case 'setFlag':
      if (!isStr(c.flag)) bad('缺少 flag')
      break
    case 'sfx':
    case 'bgm':
      if (!isStr(c.name)) bad('缺少 name')
      break
    default:
      throw new Error(`${at}：未知的指令類型 ${String(c.type)}`)
  }
  return c as unknown as StoryCommand
}

/** 驗證從 JSON 讀進來的劇本；壞的會丟出指名的錯誤。 */
export function validateScript(raw: unknown): StoryScript {
  if (!isObject(raw) || !isStr(raw.id)) throw new Error('劇本缺少 id')
  if (!Array.isArray(raw.commands)) throw new Error(`劇本 ${raw.id}：commands 必須是陣列`)
  const commands = raw.commands.map((c, i) => checkCommand(c, `劇本 ${raw.id} 第 ${i + 1} 個指令`))
  return { id: raw.id, commands }
}
