import Phaser from 'phaser'
import { useSettingsStore } from '../../store/settingsStore'
import { COMMANDS, CommandState, emptyRaw } from './commandState'
import type { Command } from './commandState'
import { MirrorKeys } from './mirror'
import { touch } from './touch'

const STICK_DEADZONE = 0.4
const START_BUTTON = 9

/** 鍵盤 + 手把 + 觸控整合成抽象指令（GAME_DESIGN §4.1）。每幀開頭呼叫一次 update()。 */
export class GameInput {
  private state = new CommandState()
  private keys = {} as Record<Command, Phaser.Input.Keyboard.Key[]>
  /** 上次取樣後按下的鍵：掉幀或命中停頓時快速點一下也不會漏掉 */
  private taps = new Set<Command>()

  /** 站在反轉區裡（W7）：新按下的 ←→ 會對調 */
  mirrored = false
  private mirror = new MirrorKeys()

  private scene: Phaser.Scene

  constructor(scene: Phaser.Scene) {
    this.scene = scene
    touch.reset()
    const kb = scene.input.keyboard
    const bindings = useSettingsStore.getState().keys // 設定裡改的按鍵，下次進關卡生效
    for (const c of COMMANDS) {
      this.keys[c] = kb ? bindings[c].map((k) => kb.addKey(k)) : []
      for (const k of this.keys[c]) k.on('down', () => this.taps.add(c))
    }
  }

  update() {
    const raw = emptyRaw()
    const pad = this.scene.input.gamepad?.getPad(0)
    for (const c of COMMANDS) raw[c] = touch.held[c] || this.keys[c].some((k) => k.isDown)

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
    for (const c of touch.taps) this.taps.add(c)
    touch.taps.clear()
    this.mirror.apply(raw, this.taps, this.mirrored)
    this.state.update(raw, this.taps)
    this.taps = new Set()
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
