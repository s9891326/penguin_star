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

  update(raw: RawInput) {
    this.prev = this.cur
    this.cur = { ...raw }
  }
  isDown(c: Command) {
    return this.cur[c]
  }
  justPressed(c: Command) {
    return this.cur[c] && !this.prev[c]
  }
  justReleased(c: Command) {
    return !this.cur[c] && this.prev[c]
  }
}
