import type Phaser from 'phaser'
import { useSettingsStore } from '../../store/settingsStore'
import { FX, FX_SIZE } from '../art/fxTextures'
import type { FxKey } from '../art/fxTextures'
import { acquireImage, releaseImage } from './pool'
import { GAME_HEIGHT, GAME_WIDTH, SCREEN_X, SCREEN_Y } from '../view'

export interface SpriteFx {
  x: number
  y: number
  /** 直徑（世界單位） */
  size: number
  color?: number
  /** 秒 */
  life: number
  /** 壽命內移動的距離 */
  dx?: number
  dy?: number
  /** 結束時的大小倍率（> 1 = 擴散） */
  grow?: number
  alpha?: number
  /** 起始角度與壽命內轉多少（度） */
  angle?: number
  spin?: number
  /** 壓扁 / 拉長：高度相對寬度的倍率 */
  ratio?: number
  flipX?: boolean
  depth?: number
  ease?: string
}

const lowFx = () => useSettingsStore.getState().lowFx

/** 放一張特效貼圖，移動、縮放、淡出後自動消失。 */
export function spriteFx(scene: Phaser.Scene, key: FxKey, o: SpriteFx) {
  const s = o.size / FX_SIZE
  const ratio = o.ratio ?? 1
  const grow = o.grow ?? 0.3
  const img = acquireImage(scene, o.x, o.y, key)
    .setScale(s, s * ratio)
    .setTint(o.color ?? 0xffffff)
    .setAlpha(o.alpha ?? 1)
    .setAngle(o.angle ?? 0)
    .setFlipX(o.flipX ?? false)
    .setDepth(o.depth ?? 7)
  const ease = o.ease ?? 'Quad.easeOut'
  scene.tweens.add({
    targets: img,
    x: o.x + (o.dx ?? 0),
    y: o.y + (o.dy ?? 0),
    scaleX: s * grow,
    scaleY: s * ratio * grow,
    angle: (o.angle ?? 0) + (o.spin ?? 0),
    // 前半段保持清楚，後半段才淡出
    alpha: { value: 0, ease: 'Cubic.easeIn' },
    duration: o.life * 1000,
    ease,
    onComplete: () => releaseImage(img),
  })
}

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
  const n = lowFx() ? Math.ceil(count / 2) : count
  for (let i = 0; i < n; i++) {
    const angle = (Math.PI * 2 * i) / n + Math.random() * 0.8
    const dist = spread * (0.5 + Math.random() * 0.7)
    spriteFx(scene, star ? FX.star : FX.dot, {
      x,
      y,
      dx: Math.cos(angle) * dist,
      dy: Math.sin(angle) * dist - 6,
      size: radius * (star ? 3.6 : 2) * (0.7 + Math.random() * 0.6),
      color: colors[i % colors.length],
      life,
      spin: star ? 180 : 0,
      depth: opts.depth ?? 8,
    })
  }
}

/** 往外擴散的衝擊圈，radius = 最後的半徑。 */
export function shockRing(
  scene: Phaser.Scene,
  x: number,
  y: number,
  radius: number,
  color = 0xffffff,
  ratio = 1,
) {
  spriteFx(scene, FX.ring, {
    x,
    y,
    size: radius * 0.6,
    grow: 1 / 0.3,
    color,
    ratio,
    life: 0.28,
    alpha: 0.95,
    ease: 'Cubic.easeOut',
  })
}

/** 變身（吸收怪物得到能力）：光柱 + 光暈 + 兩圈衝擊圈 + 往四周飛的星星，顏色跟著能力。 */
export function transformFx(scene: Phaser.Scene, x: number, y: number, color: number) {
  spriteFx(scene, FX.glow, {
    x,
    y: y - 20,
    size: 60,
    color,
    ratio: 3,
    grow: 1.3,
    life: 0.6,
    depth: 4,
  })
  spriteFx(scene, FX.glow, { x, y, size: 110, color: 0xffffff, grow: 1.4, life: 0.4 })
  shockRing(scene, x, y, 62, color)
  scene.time.delayedCall(120, () => shockRing(scene, x, y, 44, 0xffffff))
  burst(scene, x, y, {
    count: 16,
    colors: [color, 0xffffff, 0xffd96b],
    star: true,
    spread: 62,
    radius: 4,
    life: 0.7,
  })
}

/** 腳邊的煙塵：dir = 往哪邊飄（0 = 兩側各一團，落地用）。 */
export function dust(scene: Phaser.Scene, x: number, feetY: number, dir: -1 | 0 | 1, size = 9) {
  if (lowFx()) return
  for (const d of dir === 0 ? [-1, 1] : [dir])
    spriteFx(scene, FX.puff, {
      x: x + d * 5,
      y: feetY - size * 0.3,
      dx: d * (10 + Math.random() * 6),
      dy: -3 - Math.random() * 4,
      size,
      grow: 1.5,
      alpha: 0.9,
      life: 0.36,
      depth: 4,
    })
}

/** 畫面上緩緩飄落的雪花（貼在鏡頭上，不隨地圖捲動）。 */
export function snowfall(scene: Phaser.Scene): Phaser.GameObjects.Image[] {
  if (lowFx()) return []
  const flakes: Phaser.GameObjects.Image[] = []
  const count = Math.round(GAME_WIDTH / 19)
  for (let i = 0; i < count; i++) {
    const near = Math.random() // 越近越大、越快
    const size = 1.6 + near * 3.2
    const flake = scene.add
      .image(SCREEN_X + Math.random() * GAME_WIDTH, 0, near > 0.8 ? FX.flake : FX.dot)
      .setScale((size * (near > 0.8 ? 1.5 : 1)) / FX_SIZE)
      .setAlpha(0.45 + near * 0.45)
      .setScrollFactor(0)
      .setDepth(near > 0.5 ? 9 : -5)
    flakes.push(flake)
    const fall = scene.tweens.add({
      targets: flake,
      y: { from: SCREEN_Y - 6, to: SCREEN_Y + GAME_HEIGHT + 6 },
      angle: 180,
      duration: 12000 - near * 6000 + Math.random() * 2000,
      repeat: -1,
    })
    fall.seek(Math.random() * 6000) // 一開始就散在整個畫面
    scene.tweens.add({
      targets: flake,
      x: flake.x + 14 + Math.random() * 22,
      duration: 1800 + Math.random() * 1800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    })
  }
  return flakes
}
