import type Phaser from 'phaser'
import { ITEM_TEX } from '../art/enemyArt'
import { SHARD_TEX } from '../art/levelArt'
import type { Rect } from './playerLogic'

export type CollectibleKind = 'star' | 'fish' | 'shard'

const HALF = 7

/** 收集品：星星（100 顆 +1 命）、魚乾（回 2 格血）、警徽碎片（每關 3 個，進結算）。上下輕輕浮動，被玩家碰到就收走。 */
export class Collectible {
  alive = true
  readonly x: number
  readonly y: number
  readonly kind: CollectibleKind
  private scene: Phaser.Scene
  private image: Phaser.GameObjects.Image
  private bob: Phaser.Tweens.Tween

  constructor(scene: Phaser.Scene, x: number, y: number, kind: CollectibleKind) {
    this.scene = scene
    this.x = x
    this.y = y
    this.kind = kind
    if (kind === 'shard' && scene.textures.exists(SHARD_TEX))
      this.image = scene.add.image(x, y, SHARD_TEX)
    else {
      this.image = scene.add.image(x, y, ITEM_TEX[kind === 'fish' ? 'fish' : 'star'])
      // TODO: 換成 Gemini 圖（警徽碎片，見 docs/ART_PROMPTS.md）：圖到之前用放大染色的星星佔位
      if (kind === 'shard') this.image.setTint(0x7fd6ff).setScale(1.5)
    }
    this.image.setDepth(3)
    this.bob = scene.tweens.add({
      targets: this.image,
      y: y - 3,
      duration: 600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    })
  }

  bounds(): Rect {
    return { x: this.x - HALF, y: this.y - HALF, w: HALF * 2, h: HALF * 2 }
  }

  /** 被收走：放大淡出。 */
  collect() {
    if (!this.alive) return
    this.alive = false
    this.bob.stop()
    this.scene.tweens.add({
      targets: this.image,
      scale: 1.8,
      alpha: 0,
      y: this.image.y - 10,
      duration: 200,
      onComplete: () => this.image.destroy(),
    })
  }

  destroy() {
    if (!this.alive) return
    this.alive = false
    this.bob.stop()
    this.image.destroy()
  }
}
