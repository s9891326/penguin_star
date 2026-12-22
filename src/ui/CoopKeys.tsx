import { COMMAND_LABELS, keyLabel } from '../game/systems/keyBindings'
import type { KeyMap } from '../game/systems/keyBindings'
import { COOP_KEYS } from '../game/systems/coop'

const line = (keys: KeyMap) =>
  [
    [keys.up, keys.left, keys.down, keys.right].map(([k]) => keyLabel(k)).join('') + ' 移動',
    ...(['jump', 'action', 'drop'] as const).map(
      (c) => `${keyLabel(keys[c][0])} ${COMMAND_LABELS[c]}`,
    ),
  ].join(' · ')

/** 雙人模式的按鍵說明（世界地圖、暫停選單）。 */
export function CoopKeys({ className = '' }: { className?: string }) {
  return (
    <div className={`coop-keys ${className}`}>
      <span>1P：{line(COOP_KEYS[0])}</span>
      <span>2P：{line(COOP_KEYS[1])}</span>
      <span>接一支手把給 2P，接兩支各用一支</span>
    </div>
  )
}
