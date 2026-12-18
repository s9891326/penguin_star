import type Phaser from 'phaser'
import type { AbilityId } from '../abilities/types'
import { TEXTURE_SCALE } from '../art/textureFactory'
import { tuning } from './playerTuning'

const PICKUP_DELAY = 0.6
const BLINK_AT = 2
/** 戴在頭上的縮放 = 1/TEXTURE_SCALE × 0.9（帽子比例）× 0.75（玩家縮放） */
const SCALE = (1 / TEXTURE_SCALE) * 0.9 * 0.75

/** 受傷時彈飛的能力帽：落地後可撿回，hatLostTime 秒後消失（最後兩秒閃爍）。 */
export class HatPickup {
  readonly abilityId: AbilityId
  readonly image: Phaser.Physics.Arcade.Image
  alive = true
  private life = tuning.hatLostTime
  private delay = PICKUP_DELAY

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    abilityId: AbilityId,
    textureKey: string,
    vx: number,
    group: Phaser.Physics.Arcade.Group,
  ) {
    this.abilityId = abilityId
    this.image = scene.physics.add
      .image(x, y, textureKey)
      .setOrigin(0.5) // 帽子貼圖自帶 rig 用的軸心，掉落物要置中
      .setScale(SCALE * 1.4)
      .setDepth(5)
    group.add(this.image)
    this.image.setData('pickup', this)
    this.image.setBounce(0.45, 0.45).setCollideWorldBounds(true).setDragX(80)
    this.image.setVelocity(vx, -230)
  }

  /** 剛彈出的一小段時間不能撿（不然會立刻被身體撿回去）。 */
  get ready() {
    return this.alive && this.delay <= 0
  }

  update(dt: number) {
    if (!this.alive) return
    this.delay -= dt
    this.life -= dt
    if (this.life <= 0) {
      this.destroy()
      return
    }
    this.image.setAlpha(this.life < BLINK_AT ? (Math.floor(this.life * 8) % 2 ? 0.3 : 1) : 1)
  }

  destroy() {
    this.alive = false
    this.image.destroy()
  }
}
