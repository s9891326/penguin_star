import Phaser from 'phaser'
import { COMMANDS, CommandState, emptyRaw } from './commandState'
import type { Command } from './commandState'

const KEYS: Record<Command, string[]> = {
  left: ['LEFT'],
  right: ['RIGHT'],
  up: ['UP'],
  down: ['DOWN'],
  jump: ['Z', 'SPACE'],
  action: ['X'],
  drop: ['C'],
  pause: ['ESC', 'P'],
}

const STICK_DEADZONE = 0.4
const START_BUTTON = 9

/** 鍵盤 + 手把整合成抽象指令（GAME_DESIGN §4.1）。每幀開頭呼叫一次 update()。 */
export class GameInput {
  private state = new CommandState()
  private keys = {} as Record<Command, Phaser.Input.Keyboard.Key[]>

  private scene: Phaser.Scene

  constructor(scene: Phaser.Scene) {
    this.scene = scene
    const kb = scene.input.keyboard
    for (const c of COMMANDS) {
      this.keys[c] = kb ? KEYS[c].map((k) => kb.addKey(k)) : []
    }
  }

  update() {
    const raw = emptyRaw()
    const pad = this.scene.input.gamepad?.getPad(0)
    for (const c of COMMANDS) raw[c] = this.keys[c].some((k) => k.isDown)

    if (pad?.connected) {
      const x = pad.leftStick.x
      const y = pad.leftStick.y
      raw.left ||= pad.left || x < -STICK_DEADZONE
      raw.right ||= pad.right || x > STICK_DEADZONE
      raw.up ||= pad.up || y < -STICK_DEADZONE
      raw.down ||= pad.down || y > STICK_DEADZONE
      raw.jump ||= pad.A
      raw.action ||= pad.B || pad.X
      raw.drop ||= pad.Y
      raw.pause ||= pad.buttons[START_BUTTON]?.pressed ?? false
    }
    this.state.update(raw)
  }

  isDown(c: Command) {
    return this.state.isDown(c)
  }
  justPressed(c: Command) {
    return this.state.justPressed(c)
  }
  justReleased(c: Command) {
    return this.state.justReleased(c)
  }
}
