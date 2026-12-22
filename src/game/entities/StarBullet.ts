import Phaser from 'phaser'
import { ART_SCALE } from '../art/artScale'
import { ITEM_TEX } from '../art/enemyArt'
import { FX } from '../art/fxTextures'
import { useSettingsStore } from '../../store/settingsStore'
import { acquireImage, releaseImage } from '../systems/pool'
import { burst, shockRing, spriteFx } from '../systems/fx'
import { tuning } from './playerTuning'
import { overlaps, pointInRects } from './playerLogic'
import type { Rect } from './playerLogic'
import type { PlayerLink } from './targets'

const LIFE = 1.2
const HALF = 10
const TRAIL_INTERVAL = 0.035

/** 帽子吐出來的星星子彈：直線飛，打到敵人造成傷害，撞牆消失。 */
export class StarBullet {
  private star: Phaser.GameObjects.Image
  private trail = 0
  private dir: 1 | -1
  private life = LIFE
  private scene: Phaser.Scene
  private link: PlayerLink
  private walls: Rect[]

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    dir: 1 | -1,
    link: PlayerLink,
    walls: Rect[],
  ) {
    this.scene = scene
    this.dir = dir
    this.link = link
    this.walls = walls
    this.star = acquireImage(scene, x, y, ITEM_TEX.star)
      .setScale(1.5 / ART_SCALE)
      .setDepth(6)
    scene.events.on(Phaser.Scenes.Events.UPDATE, this.step, this)
  }

  private step(_time: number, delta: number) {
    const dt = Math.min(delta, 50) / 1000
    const s = this.star
    s.x += this.dir * tuning.starSpeed * dt
    s.rotation += this.dir * 12 * dt
    this.life -= dt
    this.trail -= dt
    if (this.trail <= 0 && !useSettingsStore.getState().lowFx) {
      this.trail = TRAIL_INTERVAL
      spriteFx(this.scene, FX.star, {
        x: s.x,
        y: s.y + (Math.random() - 0.5) * 8,
        size: 12,
        color: Math.random() < 0.5 ? 0xfff3b0 : 0xffc93c,
        life: 0.3,
        spin: 120,
        depth: 5,
      })
    }

    const box = { x: s.x - HALF, y: s.y - HALF, w: HALF * 2, h: HALF * 2 }
    const hit = this.link.targets().find((t) => t.alive && overlaps(box, t.bounds()))
    if (hit) {
      hit.damage(tuning.starDamage, this.dir)
      this.pop()
    } else if (this.life <= 0 || pointInRects(s.x + this.dir * HALF, s.y, this.walls)) {
      this.pop()
    }
  }

  private pop() {
    const { x, y } = this.star
    this.destroy()
    shockRing(this.scene, x, y, 22, 0xfff3b0)
    burst(this.scene, x, y, { count: 7, colors: [0xffd96b, 0xffffff], star: true, spread: 26 })
  }

  private destroy() {
    this.scene.events.off(Phaser.Scenes.Events.UPDATE, this.step, this)
    releaseImage(this.star)
  }
}
