import { COMMANDS } from './commandState'
import type { Command } from './commandState'

/** 按鍵設定（Phaser 的按鍵名稱，例如 'Z'、'SPACE'、'LEFT'）。純邏輯，不依賴 Phaser。 */
export type KeyMap = Record<Command, string[]>

export const DEFAULT_KEYS: KeyMap = {
  left: ['LEFT'],
  right: ['RIGHT'],
  up: ['UP'],
  down: ['DOWN'],
  jump: ['Z', 'SPACE'],
  action: ['X'],
  drop: ['C'],
  pause: ['ESC', 'P'],
}

/** 可以在設定裡重新指定的指令（暫停鍵固定 Esc / P，React 的暫停選單也是用這兩個鍵）。 */
export const REBINDABLE: readonly Command[] = [
  'left',
  'right',
  'up',
  'down',
  'jump',
  'action',
  'drop',
]

export const COMMAND_LABELS: Record<Command, string> = {
  left: '向左',
  right: '向右',
  up: '向上／進門',
  down: '向下／蹲／吸收',
  jump: '跳躍／拍翅',
  action: '套索／能力',
  drop: '丟棄能力',
  pause: '暫停',
}

/** 已被關卡內建功能占用（暫停、開發用的重來 / 受傷），不能指定。 */
const RESERVED = ['ESC', 'P', 'R', 'H']

const DIGITS = ['ZERO', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE']
const ARROWS: Record<string, string> = {
  ArrowLeft: 'LEFT',
  ArrowRight: 'RIGHT',
  ArrowUp: 'UP',
  ArrowDown: 'DOWN',
}
const OTHERS: Record<string, string> = {
  Space: 'SPACE',
  Enter: 'ENTER',
  ShiftLeft: 'SHIFT',
  ShiftRight: 'SHIFT',
}

/** KeyboardEvent.code → Phaser 按鍵名稱；不支援的鍵回傳 null。 */
export function codeToKeyName(code: string): string | null {
  const letter = /^Key([A-Z])$/.exec(code)
  if (letter) return letter[1]
  const digit = /^Digit([0-9])$/.exec(code)
  if (digit) return DIGITS[Number(digit[1])]
  return ARROWS[code] ?? OTHERS[code] ?? null
}

export function isReserved(name: string): boolean {
  return RESERVED.includes(name)
}

/** 畫面上顯示的鍵名。 */
export function keyLabel(name: string): string {
  const special: Record<string, string> = {
    LEFT: '←',
    RIGHT: '→',
    UP: '↑',
    DOWN: '↓',
    SPACE: '空白',
    ESC: 'Esc',
    SHIFT: 'Shift',
    ENTER: 'Enter',
  }
  const digit = DIGITS.indexOf(name)
  return special[name] ?? (digit >= 0 ? String(digit) : name)
}

/**
 * 把 command 的按鍵改成 name。
 * 這個鍵已被其他指令用掉（或是保留鍵）→ 不改，回傳 conflict（保留鍵時為 'reserved'）。
 */
export function rebind(
  keys: KeyMap,
  command: Command,
  name: string,
): { keys: KeyMap; conflict: Command | 'reserved' | null } {
  if (isReserved(name)) return { keys, conflict: 'reserved' }
  const other = COMMANDS.find((c) => c !== command && keys[c].includes(name))
  if (other) return { keys, conflict: other }
  return { keys: { ...keys, [command]: [name] }, conflict: null }
}

/** 讀回存檔時補齊缺的指令、丟掉壞資料。 */
export function sanitizeKeys(stored: unknown): KeyMap {
  const out: KeyMap = structuredClone(DEFAULT_KEYS)
  if (!stored || typeof stored !== 'object') return out
  for (const c of COMMANDS) {
    const list = (stored as Record<string, unknown>)[c]
    if (Array.isArray(list) && list.length > 0 && list.every((k) => typeof k === 'string'))
      out[c] = list as string[]
  }
  return out
}
