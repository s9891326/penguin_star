import type Phaser from 'phaser'

/** 每個場景一份閒置的 Image：特效、子彈用完放回來，不一直 new / destroy。 */
const pools = new WeakMap<Phaser.Scene, Phaser.GameObjects.Image[]>()

function poolOf(scene: Phaser.Scene) {
  let pool = pools.get(scene)
  if (!pool) {
    pool = []
    pools.set(scene, pool)
    // 場景關閉時顯示物件都會被銷毀，池子跟著丟掉
    scene.events.once('shutdown', () => pools.delete(scene))
  }
  return pool
}

/** 拿一張狀態和 scene.add.image 剛建立時一樣的 Image。 */
export function acquireImage(scene: Phaser.Scene, x: number, y: number, key: string) {
  const img = poolOf(scene).pop()
  if (!img) return scene.add.image(x, y, key)
  scene.children.bringToTop(img)
  return img
    .setTexture(key)
    .setPosition(x, y)
    .setScale(1)
    .setRotation(0)
    .setAlpha(1)
    .setFlip(false, false)
    .clearTint()
    .setDepth(0)
    .setScrollFactor(1)
    .setActive(true)
    .setVisible(true)
}

/** 放回池子。放回後就不能再碰它（可能已經被別人拿走）。 */
export function releaseImage(img: Phaser.GameObjects.Image) {
  if (!img.scene) return // 場景已經把它銷毀
  img.setActive(false).setVisible(false)
  poolOf(img.scene).push(img)
}
