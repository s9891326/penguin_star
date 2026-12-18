import Phaser from 'phaser'

export interface BurstOptions {
  count?: number
  colors?: number[]
  /** 粒子飛出去的距離（像素） */
  spread?: number
  radius?: number
  /** 秒 */
  life?: number
  /** 粒子畫成星星而不是圓點 */
  star?: boolean
  depth?: number
}

/** 在 (x, y) 爆出一圈會淡出的小粒子（受擊星星、死亡煙霧、落地雪花）。 */
export function burst(scene: Phaser.Scene, x: number, y: number, opts: BurstOptions = {}) {
  const {
    count = 6,
    colors = [0xffffff],
    spread = 28,
    radius = 3,
    life = 0.35,
    star = false,
  } = opts
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.8
    const dist = spread * (0.5 + Math.random() * 0.7)
    const color = colors[i % colors.length]
    const r = radius * (0.7 + Math.random() * 0.6)
    const dot = star
      ? scene.add.star(x, y, 5, r * 0.5, r * 1.3, color)
      : scene.add.circle(x, y, r, color)
    dot.setDepth(opts.depth ?? 8)
    scene.tweens.add({
      targets: dot,
      x: x + Math.cos(angle) * dist,
      y: y + Math.sin(angle) * dist - 6,
      alpha: 0,
      scale: 0.3,
      angle: star ? 180 : 0,
      duration: life * 1000,
      ease: 'Quad.easeOut',
      onComplete: () => dot.destroy(),
    })
  }
}

/** 畫面上緩緩飄落的雪花（貼在鏡頭上，不隨地圖捲動）。 */
export function snowfall(scene: Phaser.Scene, count = 28) {
  const { width, height } = scene.scale
  for (let i = 0; i < count; i++) {
    const flake = scene.add
      .circle(Math.random() * width, 0, 1 + Math.random() * 1.4, 0xffffff, 0.75)
      .setScrollFactor(0)
      .setDepth(9)
    const drift = 14 + Math.random() * 22
    scene.tweens.add({
      targets: flake,
      y: { from: -6, to: height + 6 },
      duration: 6000 + Math.random() * 5000,
      delay: Math.random() * 6000,
      repeat: -1,
    })
    scene.tweens.add({
      targets: flake,
      x: flake.x + drift,
      duration: 1800 + Math.random() * 1800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    })
  }
}
