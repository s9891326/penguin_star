export const COMMANDS = ['left', 'right', 'up', 'down', 'jump', 'action', 'drop', 'pause'] as const
export type Command = (typeof COMMANDS)[number]
export type RawInput = Record<Command, boolean>

export const emptyRaw = (): RawInput => ({
  left: false,
  right: false,
  up: false,
  down: false,
  jump: false,
  action: false,
  drop: false,
  pause: false,
})

/** 每幀餵入「原始按住狀態」，得到 isDown / justPressed / justReleased。 */
export class CommandState {
  private cur = emptyRaw()
  private prev = emptyRaw()
  private taps: ReadonlySet<Command> = new Set()

  /** taps：上次取樣後按下過的指令；就算已經放開（快速點一下）也算按了這一幀。 */
  update(raw: RawInput, taps: ReadonlySet<Command> = new Set()) {
    this.prev = this.cur
    this.cur = { ...raw }
    for (const c of taps) this.cur[c] = true
    this.taps = taps
  }
  isDown(c: Command) {
    return this.cur[c]
  }
  justPressed(c: Command) {
    return this.cur[c] && (!this.prev[c] || this.taps.has(c))
  }
  justReleased(c: Command) {
    return !this.cur[c] && this.prev[c]
  }
}
