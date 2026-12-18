import Phaser from 'phaser'
import type { ActionName } from '../game/art/animations'
import { PenguinRig } from '../game/art/PenguinRig'
import { loadPenguinTextures } from '../game/art/textureFactory'
import { GAME_HEIGHT, GAME_WIDTH, setupCamera } from '../game/view'
import { useCharacterPreview } from './characterPreviewStore'

const GROUND_Y = GAME_HEIGHT - 40

/** 開發用：?dev=character 的角色預覽場景，狀態由 characterPreviewStore（React 面板）驅動。 */
export class DevCharacterScene extends Phaser.Scene {
  private rig?: PenguinRig
  private gone = false
  private lastAction?: string
  private lastReplay = -1

  constructor() {
    super('DevCharacterScene')
  }

  create() {
    setupCamera(this.cameras.main).setBackgroundColor('#cfe6f7')
    this.add
      .rectangle(GAME_WIDTH / 2, GROUND_Y + 20, GAME_WIDTH, 40, 0xffffff)
      .setStrokeStyle(2, 0x9bb8d3)

    const unsubscribe = useCharacterPreview.subscribe(() => this.sync())
    const cleanup = () => {
      this.gone = true
      unsubscribe()
    }
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, cleanup)
    this.events.once(Phaser.Scenes.Events.DESTROY, cleanup)

    void loadPenguinTextures(this.textures).then(() => {
      if (this.gone) return
      this.rig = new PenguinRig(this, GAME_WIDTH * 0.62, GROUND_Y)
      this.sync()
    })
  }

  private sync() {
    const rig = this.rig
    if (!rig) return
    const s = useCharacterPreview.getState()

    rig.setPalette(s.palette).setHat(s.hat).setFacing(s.facing).setScale(s.zoom)
    rig.speed = s.speed

    if (s.action !== this.lastAction || s.replay !== this.lastReplay) {
      this.lastAction = s.action
      this.lastReplay = s.replay
      this.playLooping(rig, s.action)
    }
    if (s.speed === 0) rig.seek(s.progress)
  }

  /** 一次性動作播完後自動重播（可在面板關閉）。 */
  private playLooping(rig: PenguinRig, action: ActionName) {
    rig.play(action, {
      onComplete: () => {
        this.time.delayedCall(600, () => {
          const cur = useCharacterPreview.getState()
          if (!this.gone && cur.autoReplay && cur.action === action) this.playLooping(rig, action)
        })
      },
    })
  }
}
