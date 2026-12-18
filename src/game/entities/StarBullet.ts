import Phaser from 'phaser'
import { tuning } from './playerTuning'
import { overlaps, pointInRects } from './playerLogic'
import type { Rect } from './playerLogic'
import type { PlayerLink } from './targets'

const LIFE = 1.2
const HALF = 6

/** 帽子吐出來的星星子彈：直線飛，打到敵人造成傷害，撞牆消失。 */
export class StarBullet {
  private star: Phaser.GameObjects.Star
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
    this.star = scene.add.star(x, y, 5, 3.5, 8, 0xffd96b).setStrokeStyle(1.5, 0xb8861b).setDepth(6)
    scene.events.on(Phaser.Scenes.Events.UPDATE, this.step, this)
  }

  private step(_time: number, delta: number) {
    const dt = Math.min(delta, 50) / 1000
    const s = this.star
    s.x += this.dir * tuning.starSpeed * dt
    s.rotation += this.dir * 12 * dt
    this.life -= dt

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
    const spark = this.scene.add.circle(x, y, 5, 0xfff3b0, 0.9).setDepth(7)
    this.scene.tweens.add({
      targets: spark,
      scale: 2,
      alpha: 0,
      duration: 180,
      onComplete: () => spark.destroy(),
    })
  }

  private destroy() {
    this.scene.events.off(Phaser.Scenes.Events.UPDATE, this.step, this)
    this.star.destroy()
  }
}
