import type Phaser from 'phaser'
import type { AbilityId } from '../abilities/types'
import { TEXTURE_SCALE } from '../art/textureFactory'
import { dust } from '../systems/fx'
import { tuning } from './playerTuning'

const PICKUP_DELAY = 0.6
const BLINK_AT = 2
/** 戴在頭上的縮放 = 1/TEXTURE_SCALE × 0.9（帽子比例）× 0.75（玩家縮放） */
const SCALE = (1 / TEXTURE_SCALE) * 0.9 * 0.75

/** 丟掉的帽子：人離開它這麼久之後才撿得起來 */
const KEPT_DELAY = 0.15

/**
 * 掉在地上的能力帽，走過去就撿起來。受傷彈飛的 hatLostTime 秒後消失（最後兩秒閃爍）；
 * 自己丟掉的（kept）轉著飛出去，之後一直留在地上。
 */
export class HatPickup {
  readonly abilityId: AbilityId
  readonly image: Phaser.Physics.Arcade.Image
  /** 自己丟掉的：不會消失 */
  readonly kept: boolean
  alive = true
  private landed = false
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
    kept = false,
  ) {
    this.abilityId = abilityId
    this.kept = kept
    this.image = scene.physics.add
      .image(x, y, textureKey)
      .setOrigin(0.5) // 帽子貼圖自帶 rig 用的軸心，掉落物要置中
      .setScale(SCALE * 1.4)
      .setDepth(5)
    group.add(this.image)
    this.image.setData('pickup', this)
    this.image.setBounce(0.45, 0.45).setCollideWorldBounds(true).setDragX(80)
    this.image.setVelocity(vx, -230)
    if (kept) this.image.setAngularVelocity(vx * 8)
  }

  /** 剛彈出的一小段時間不能撿（不然會立刻被身體撿回去）。 */
  get ready() {
    return this.alive && this.delay <= 0
  }

  /** 剛丟掉、人還貼著它：等離開了才撿得起來（不然丟在牆邊會馬上戴回去）。 */
  touch() {
    if (this.kept && this.delay > 0) this.delay = Math.max(this.delay, KEPT_DELAY)
  }

  update(dt: number) {
    if (!this.alive) return
    this.delay -= dt
    if (this.kept) {
      if (!this.landed && this.image.body!.blocked.down) {
        this.landed = true
        this.image.setAngularVelocity(0).setAngle(0)
        dust(this.image.scene, this.image.x, this.image.getBounds().bottom, 0, 9)
      }
      return
    }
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
