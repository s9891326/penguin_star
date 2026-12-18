import Phaser from 'phaser'
import type { ActionName } from '../art/animations'
import type { PaletteId } from '../art/palettes'
import { PenguinRig } from '../art/PenguinRig'
import { loadPenguinTextures } from '../art/textureFactory'

export interface PenguinLook {
  action: ActionName
  facing: 'left' | 'right'
  /** 調色盤（預設藍企鵝） */
  palette?: PaletteId
}

/** 標題畫面 / 世界地圖用的小畫布：只放一隻會動的企鵝（背景透明）。 */
export class PenguinShowcaseScene extends Phaser.Scene {
  private rig?: PenguinRig
  private look: PenguinLook
  private gone = false
  private palette: PaletteId

  constructor(look: PenguinLook) {
    super('PenguinShowcaseScene')
    this.look = look
    this.palette = look.palette ?? 'blue'
  }

  create() {
    this.cameras.main.setRoundPixels(false)
    const cleanup = () => (this.gone = true)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, cleanup)
    this.events.once(Phaser.Scenes.Events.DESTROY, cleanup)

    void loadPenguinTextures(this.textures).then(() => {
      if (this.gone) return
      const { width, height } = this.scale
      this.rig = new PenguinRig(this, width / 2, height * 0.96, this.look.palette).setScale(
        width / 100,
      )
      this.setLook(this.look)
    })
  }

  setLook(look: PenguinLook) {
    this.look = look
    const rig = this.rig
    if (!rig) return
    rig.setFacing(look.facing)
    const palette = look.palette ?? 'blue'
    if (palette !== this.palette) rig.setPalette((this.palette = palette))
    if (rig.currentAction !== look.action) rig.play(look.action)
  }
}
